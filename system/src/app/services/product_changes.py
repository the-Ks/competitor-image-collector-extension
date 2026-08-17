from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Literal

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.time import utc_iso
from app.models.product import Product, ProductChangeEvent, ProductImage, ProductMonitoringTarget, ProductSnapshot
from app.services.product_images import cover_image_url, image_to_public_dict
from app.services.taobao_snapshots import SUPPORTED_SCHEMA, SUPPORTED_SELECTOR_CONTRACT, decode_json

MONITORING_ACTIVE = "ACTIVE"
MONITORING_PAUSED = "PAUSED"
EVENT_SOURCE_SNAPSHOT = "SNAPSHOT"
EVENT_SOURCE_IMAGE_UPLOAD = "IMAGE_UPLOAD"
SUPPORTED_MONITORING_STATUSES = (MONITORING_ACTIVE, MONITORING_PAUSED)

PRICE_CHANGE_TYPES = {"CURRENT_PRICE_CHANGED", "ORIGINAL_PRICE_CHANGED"}
CONTEXT_STATUS_KNOWN = "KNOWN"
CONTEXT_STATUS_UNKNOWN = "UNKNOWN"
CONTEXT_COMPARISON_SAME = "SAME"
CONTEXT_COMPARISON_DIFFERENT = "DIFFERENT"
CONTEXT_COMPARISON_UNKNOWN = "UNKNOWN"
SNAPSHOT_CHANGE_TYPES = {
    "CONTEXT_CHANGED",
    "VISIBLE_TEXT_CHANGED",
    "CURRENT_PRICE_CHANGED",
    "ORIGINAL_PRICE_CHANGED",
    "PROMOTION_CHANGED",
    "SALES_CHANGED",
    "TITLE_CHANGED",
    "PARAMETER_ADDED",
    "PARAMETER_REMOVED",
    "PARAMETER_CHANGED",
    "REVIEW_STATE_CHANGED",
}
IMAGE_CHANGE_TYPES = {"IMAGE_ADDED"}
SUPPORTED_CHANGE_TYPES = SNAPSHOT_CHANGE_TYPES | IMAGE_CHANGE_TYPES

MONEY_TOKEN_PATTERN = re.compile(r"(?:[¥￥]\s*)?(\d+(?:\.\d+)?)")
SALES_PATTERN = re.compile(r"已\s*售\s*(\d+)\s*(\+?)")


@dataclass(frozen=True)
class ChangeCandidate:
    source: str
    change_type: str
    field_path: str
    old_value: str | None
    new_value: str | None
    reliable_numeric_delta: str | None = None
    numeric_delta_kind: str | None = None
    previous_snapshot_id: int | None = None
    current_snapshot_id: int | None = None
    comparison_batch: str = ""


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def normalize_text(value: str | None) -> str | None:
    if value is None:
        return None
    normalized = unicodedata.normalize("NFKC", value)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def normalize_required_text(value: str) -> str:
    return normalize_text(value) or ""


def stable_json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def joined_display(values: list[str]) -> str | None:
    cleaned = [value for value in (normalize_text(item) for item in values) if value]
    return "；".join(cleaned) if cleaned else None


def display_pair(label: str, value: str | None) -> str | None:
    normalized = normalize_text(value)
    return f"{label}={normalized}" if normalized else None


def context_sensitive_display(snapshot: ProductSnapshot) -> str | None:
    parts = [
        display_pair("当前价", snapshot.current_price_text),
        display_pair("原价", snapshot.original_price_text),
        display_pair("优惠", joined_display(decode_json(snapshot.promotion_texts))),
        display_pair("销量", snapshot.sales_text),
    ]
    values = [part for part in parts if part]
    return "；".join(values) if values else None


def snapshot_context_relation(previous: ProductSnapshot, current: ProductSnapshot) -> str:
    if (
        previous.context_status == CONTEXT_STATUS_KNOWN
        and current.context_status == CONTEXT_STATUS_KNOWN
        and previous.context_signature
        and current.context_signature
    ):
        if previous.context_signature == current.context_signature:
            return CONTEXT_COMPARISON_SAME
        return CONTEXT_COMPARISON_DIFFERENT
    return CONTEXT_COMPARISON_UNKNOWN


def append_context_changed(
    output: list[ChangeCandidate],
    *,
    previous_snapshot_id: int,
    current_snapshot_id: int,
    comparison_batch: str,
) -> None:
    output.append(
        ChangeCandidate(
            source=EVENT_SOURCE_SNAPSHOT,
            change_type="CONTEXT_CHANGED",
            field_path="capture_context",
            old_value="商品展示上下文 A",
            new_value="商品展示上下文 B",
            reliable_numeric_delta=None,
            numeric_delta_kind=None,
            previous_snapshot_id=previous_snapshot_id,
            current_snapshot_id=current_snapshot_id,
            comparison_batch=comparison_batch,
        )
    )


def append_visible_text_changed_if_needed(
    output: list[ChangeCandidate],
    *,
    previous: ProductSnapshot,
    current: ProductSnapshot,
    comparison_batch: str,
) -> None:
    append_if_changed(
        output,
        change_type="VISIBLE_TEXT_CHANGED",
        field_path="product.context_sensitive_display",
        old_value=context_sensitive_display(previous),
        new_value=context_sensitive_display(current),
        previous_snapshot_id=previous.id,
        current_snapshot_id=current.id,
        comparison_batch=comparison_batch,
    )


def snapshot_contract_supported(snapshot: ProductSnapshot) -> bool:
    return (
        snapshot.schema_version == SUPPORTED_SCHEMA
        and snapshot.selector_contract_version == SUPPORTED_SELECTOR_CONTRACT
    )


def latest_snapshot(session: Session, product_id: int) -> ProductSnapshot | None:
    return session.scalar(
        select(ProductSnapshot)
        .where(ProductSnapshot.product_id == product_id)
        .order_by(ProductSnapshot.last_received_at.desc(), ProductSnapshot.server_received_at.desc(), ProductSnapshot.id.desc())
        .limit(1)
    )


def max_image_id(session: Session, product_id: int) -> int | None:
    value = session.scalar(select(func.max(ProductImage.id)).where(ProductImage.product_id == product_id))
    return int(value) if value is not None else None


def monitoring_to_dict(target: ProductMonitoringTarget | None, product_id: int) -> dict[str, object]:
    if target is None:
        return {
            "product_id": product_id,
            "status": "NOT_MONITORED",
            "target_id": None,
            "baseline_snapshot_id": None,
            "last_compared_snapshot_id": None,
            "image_baseline_max_id": None,
            "started_at": None,
            "paused_at": None,
            "updated_at": None,
            "last_error_code": None,
        }
    return {
        "product_id": target.product_id,
        "status": target.status,
        "target_id": target.id,
        "baseline_snapshot_id": target.baseline_snapshot_id,
        "last_compared_snapshot_id": target.last_compared_snapshot_id,
        "image_baseline_max_id": target.image_baseline_max_id,
        "started_at": utc_iso(target.started_at),
        "paused_at": utc_iso(target.paused_at),
        "updated_at": utc_iso(target.updated_at),
        "last_error_code": target.last_error_code,
    }


def get_monitoring_target(session: Session, product_id: int) -> ProductMonitoringTarget | None:
    return session.scalar(
        select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == product_id)
    )


def create_monitoring_target(session: Session, product: Product) -> ProductMonitoringTarget:
    snapshot = latest_snapshot(session, product.id)
    if snapshot is None:
        raise HTTPException(status_code=409, detail={"code": "monitoring_requires_snapshot"})

    now = utc_now()
    existing = get_monitoring_target(session, product.id)
    if existing is not None:
        return existing

    target = ProductMonitoringTarget(
        product_id=product.id,
        status=MONITORING_ACTIVE,
        baseline_snapshot_id=snapshot.id,
        last_compared_snapshot_id=snapshot.id,
        image_baseline_max_id=max_image_id(session, product.id),
        started_at=now,
        paused_at=None,
        updated_at=now,
        last_error_code=None,
    )
    session.add(target)
    session.commit()
    session.refresh(target)
    return target


def set_monitoring_status(session: Session, product: Product, status: Literal["ACTIVE", "PAUSED"]) -> ProductMonitoringTarget:
    target = get_monitoring_target(session, product.id)
    if target is None:
        if status == MONITORING_PAUSED:
            raise HTTPException(status_code=404, detail={"code": "monitoring_target_not_found"})
        return create_monitoring_target(session, product)

    now = utc_now()
    if status == MONITORING_PAUSED:
        target.status = MONITORING_PAUSED
        target.paused_at = now
        target.updated_at = now
        session.commit()
        session.refresh(target)
        return target

    snapshot = latest_snapshot(session, product.id)
    if snapshot is None:
        raise HTTPException(status_code=409, detail={"code": "monitoring_requires_snapshot"})
    target.status = MONITORING_ACTIVE
    target.baseline_snapshot_id = snapshot.id
    target.last_compared_snapshot_id = snapshot.id
    target.image_baseline_max_id = max_image_id(session, product.id)
    target.paused_at = None
    target.updated_at = now
    target.last_error_code = None
    session.commit()
    session.refresh(target)
    return target


def parameter_map(snapshot: ProductSnapshot) -> dict[str, tuple[str, str]]:
    output: dict[str, tuple[str, str]] = {}
    for item in decode_json(snapshot.parameters):
        if not isinstance(item, dict):
            continue
        raw_name = str(item.get("name", ""))
        raw_value = str(item.get("value", ""))
        normalized_name = normalize_required_text(raw_name)
        normalized_value = normalize_required_text(raw_value)
        if not normalized_name:
            continue
        output[normalized_name] = (raw_name.strip(), raw_value.strip() if raw_value is not None else normalized_value)
    return output


def price_delta(old_value: str | None, new_value: str | None) -> tuple[str | None, str | None]:
    old_text = normalize_text(old_value)
    new_text = normalize_text(new_value)
    if not old_text or not new_text:
        return None, None
    if any(token in old_text or token in new_text for token in ("起", "至", "~", "—", "–")):
        return None, None
    if "-" in old_text or "-" in new_text:
        return None, None
    old_matches = MONEY_TOKEN_PATTERN.findall(old_text)
    new_matches = MONEY_TOKEN_PATTERN.findall(new_text)
    if len(old_matches) != 1 or len(new_matches) != 1:
        return None, None
    try:
        delta = Decimal(new_matches[0]) - Decimal(old_matches[0])
    except InvalidOperation:
        return None, None
    return format(delta.normalize(), "f"), "CNY"


def sales_delta(old_value: str | None, new_value: str | None) -> tuple[str | None, str | None]:
    old_text = normalize_text(old_value)
    new_text = normalize_text(new_value)
    if not old_text or not new_text:
        return None, None
    old_match = SALES_PATTERN.search(old_text)
    new_match = SALES_PATTERN.search(new_text)
    if old_match is None or new_match is None:
        return None, None
    old_plus = old_match.group(2) == "+"
    new_plus = new_match.group(2) == "+"
    if old_plus != new_plus:
        return None, None
    delta = int(new_match.group(1)) - int(old_match.group(1))
    return str(delta), "DISPLAYED_SALES_LOWER_BOUND" if old_plus else "DISPLAYED_SALES"


def make_fingerprint(candidate: ChangeCandidate) -> str:
    raw = stable_json(
        {
            "product": candidate.field_path,
            "source": candidate.source,
            "previous_snapshot_id": candidate.previous_snapshot_id,
            "current_snapshot_id": candidate.current_snapshot_id,
            "change_type": candidate.change_type,
            "old_value": candidate.old_value,
            "new_value": candidate.new_value,
            "batch": candidate.comparison_batch,
        }
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def append_if_changed(
    output: list[ChangeCandidate],
    *,
    change_type: str,
    field_path: str,
    old_value: str | None,
    new_value: str | None,
    previous_snapshot_id: int,
    current_snapshot_id: int,
    comparison_batch: str,
) -> None:
    old_norm = normalize_text(old_value)
    new_norm = normalize_text(new_value)
    if old_norm == new_norm:
        return
    reliable_numeric_delta: str | None = None
    numeric_delta_kind: str | None = None
    if change_type in PRICE_CHANGE_TYPES:
        reliable_numeric_delta, numeric_delta_kind = price_delta(old_value, new_value)
    elif change_type == "SALES_CHANGED":
        reliable_numeric_delta, numeric_delta_kind = sales_delta(old_value, new_value)
    output.append(
        ChangeCandidate(
            source=EVENT_SOURCE_SNAPSHOT,
            change_type=change_type,
            field_path=field_path,
            old_value=old_value,
            new_value=new_value,
            reliable_numeric_delta=reliable_numeric_delta,
            numeric_delta_kind=numeric_delta_kind,
            previous_snapshot_id=previous_snapshot_id,
            current_snapshot_id=current_snapshot_id,
            comparison_batch=comparison_batch,
        )
    )


def build_snapshot_change_candidates(previous: ProductSnapshot, current: ProductSnapshot) -> list[ChangeCandidate]:
    comparison_batch = f"snapshot:{previous.id}:{current.id}"
    candidates: list[ChangeCandidate] = []
    context_relation = snapshot_context_relation(previous, current)
    if context_relation == CONTEXT_COMPARISON_SAME:
        append_if_changed(
            candidates,
            change_type="CURRENT_PRICE_CHANGED",
            field_path="product.current_price_display",
            old_value=previous.current_price_text,
            new_value=current.current_price_text,
            previous_snapshot_id=previous.id,
            current_snapshot_id=current.id,
            comparison_batch=comparison_batch,
        )
        append_if_changed(
            candidates,
            change_type="ORIGINAL_PRICE_CHANGED",
            field_path="product.original_price_display",
            old_value=previous.original_price_text,
            new_value=current.original_price_text,
            previous_snapshot_id=previous.id,
            current_snapshot_id=current.id,
            comparison_batch=comparison_batch,
        )
        append_if_changed(
            candidates,
            change_type="PROMOTION_CHANGED",
            field_path="product.promotion_texts",
            old_value=joined_display(decode_json(previous.promotion_texts)),
            new_value=joined_display(decode_json(current.promotion_texts)),
            previous_snapshot_id=previous.id,
            current_snapshot_id=current.id,
            comparison_batch=comparison_batch,
        )
        append_if_changed(
            candidates,
            change_type="SALES_CHANGED",
            field_path="product.sales_display",
            old_value=previous.sales_text,
            new_value=current.sales_text,
            previous_snapshot_id=previous.id,
            current_snapshot_id=current.id,
            comparison_batch=comparison_batch,
        )
    elif context_relation == CONTEXT_COMPARISON_DIFFERENT:
        append_context_changed(
            candidates,
            previous_snapshot_id=previous.id,
            current_snapshot_id=current.id,
            comparison_batch=comparison_batch,
        )
    else:
        append_visible_text_changed_if_needed(
            candidates,
            previous=previous,
            current=current,
            comparison_batch=comparison_batch,
        )
    append_if_changed(
        candidates,
        change_type="TITLE_CHANGED",
        field_path="product.title",
        old_value=previous.title,
        new_value=current.title,
        previous_snapshot_id=previous.id,
        current_snapshot_id=current.id,
        comparison_batch=comparison_batch,
    )

    previous_params = parameter_map(previous)
    current_params = parameter_map(current)
    for name in sorted(set(current_params) - set(previous_params)):
        candidates.append(
            ChangeCandidate(
                source=EVENT_SOURCE_SNAPSHOT,
                change_type="PARAMETER_ADDED",
                field_path=f"parameters.{current_params[name][0]}",
                old_value=None,
                new_value=current_params[name][1],
                previous_snapshot_id=previous.id,
                current_snapshot_id=current.id,
                comparison_batch=comparison_batch,
            )
        )
    for name in sorted(set(previous_params) - set(current_params)):
        candidates.append(
            ChangeCandidate(
                source=EVENT_SOURCE_SNAPSHOT,
                change_type="PARAMETER_REMOVED",
                field_path=f"parameters.{previous_params[name][0]}",
                old_value=previous_params[name][1],
                new_value=None,
                previous_snapshot_id=previous.id,
                current_snapshot_id=current.id,
                comparison_batch=comparison_batch,
            )
        )
    for name in sorted(set(previous_params) & set(current_params)):
        old_display_name, old_value = previous_params[name]
        new_display_name, new_value = current_params[name]
        if normalize_text(old_value) != normalize_text(new_value):
            candidates.append(
                ChangeCandidate(
                    source=EVENT_SOURCE_SNAPSHOT,
                    change_type="PARAMETER_CHANGED",
                    field_path=f"parameters.{new_display_name or old_display_name}",
                    old_value=old_value,
                    new_value=new_value,
                    previous_snapshot_id=previous.id,
                    current_snapshot_id=current.id,
                    comparison_batch=comparison_batch,
                )
            )

    previous_comments = decode_json(previous.visible_comments)
    current_comments = decode_json(current.visible_comments)
    previous_review_state = f"{previous.review_state}|visible_count={len(previous_comments)}"
    current_review_state = f"{current.review_state}|visible_count={len(current_comments)}"
    append_if_changed(
        candidates,
        change_type="REVIEW_STATE_CHANGED",
        field_path="reviews.state",
        old_value=previous_review_state,
        new_value=current_review_state,
        previous_snapshot_id=previous.id,
        current_snapshot_id=current.id,
        comparison_batch=comparison_batch,
    )
    return candidates


def persist_candidates(session: Session, product_id: int, candidates: list[ChangeCandidate], detected_at: datetime) -> int:
    created = 0
    for candidate in candidates:
        fingerprint = make_fingerprint(candidate)
        exists = session.scalar(select(ProductChangeEvent.id).where(ProductChangeEvent.fingerprint == fingerprint))
        if exists is not None:
            continue
        session.add(
            ProductChangeEvent(
                product_id=product_id,
                source=candidate.source,
                previous_snapshot_id=candidate.previous_snapshot_id,
                current_snapshot_id=candidate.current_snapshot_id,
                change_type=candidate.change_type,
                field_path=candidate.field_path,
                old_value=candidate.old_value,
                new_value=candidate.new_value,
                reliable_numeric_delta=candidate.reliable_numeric_delta,
                numeric_delta_kind=candidate.numeric_delta_kind,
                detected_at=detected_at,
                comparison_batch=candidate.comparison_batch,
                fingerprint=fingerprint,
            )
        )
        created += 1
    return created


def mark_monitoring_error(session: Session, product_id: int, error_code: str) -> None:
    target = get_monitoring_target(session, product_id)
    if target is None:
        return
    target.last_error_code = error_code
    target.updated_at = utc_now()
    session.commit()


def process_snapshot_change(session: Session, product_id: int, snapshot_id: int) -> dict[str, object]:
    target = get_monitoring_target(session, product_id)
    if target is None or target.status != MONITORING_ACTIVE:
        return {"status": "skipped", "reason": "not_active"}
    if target.last_compared_snapshot_id == snapshot_id:
        return {"status": "skipped", "reason": "already_compared"}

    previous_snapshot_id = target.last_compared_snapshot_id or target.baseline_snapshot_id
    current = session.get(ProductSnapshot, snapshot_id)
    if current is None or current.product_id != product_id:
        mark_monitoring_error(session, product_id, "CURRENT_SNAPSHOT_NOT_FOUND")
        return {"status": "failed", "reason": "current_snapshot_not_found"}
    if previous_snapshot_id is None or previous_snapshot_id == current.id:
        target.last_compared_snapshot_id = current.id
        target.last_error_code = None
        target.updated_at = utc_now()
        session.commit()
        return {"status": "skipped", "reason": "baseline_only"}

    previous = session.get(ProductSnapshot, previous_snapshot_id)
    if previous is None or previous.product_id != product_id:
        mark_monitoring_error(session, product_id, "PREVIOUS_SNAPSHOT_NOT_FOUND")
        return {"status": "failed", "reason": "previous_snapshot_not_found"}
    if not snapshot_contract_supported(previous) or not snapshot_contract_supported(current):
        mark_monitoring_error(session, product_id, "UNSUPPORTED_SNAPSHOT_CONTRACT")
        return {"status": "failed", "reason": "unsupported_snapshot_contract"}

    detected_at = utc_now()
    try:
        candidates = build_snapshot_change_candidates(previous, current)
        created = persist_candidates(session, product_id, candidates, detected_at)
        target.last_compared_snapshot_id = current.id
        target.last_error_code = None
        target.updated_at = detected_at
        session.commit()
        return {"status": "processed", "created": created}
    except IntegrityError:
        session.rollback()
        mark_monitoring_error(session, product_id, "COMPARISON_INTEGRITY_ERROR")
        return {"status": "failed", "reason": "comparison_integrity_error"}
    except Exception:
        session.rollback()
        mark_monitoring_error(session, product_id, "COMPARISON_FAILED")
        return {"status": "failed", "reason": "comparison_failed"}


def process_image_added_change(session: Session, image: ProductImage, created: bool) -> dict[str, object]:
    if not created:
        return {"status": "skipped", "reason": "duplicate_image"}
    target = get_monitoring_target(session, image.product_id)
    if target is None or target.status != MONITORING_ACTIVE:
        return {"status": "skipped", "reason": "not_active"}
    if target.image_baseline_max_id is not None and image.id <= target.image_baseline_max_id:
        return {"status": "skipped", "reason": "baseline_image"}
    product = session.get(Product, image.product_id)
    if product is None:
        return {"status": "failed", "reason": "product_not_found"}
    detected_at = utc_now()
    candidate = ChangeCandidate(
        source=EVENT_SOURCE_IMAGE_UPLOAD,
        change_type="IMAGE_ADDED",
        field_path=f"images.{image.category}",
        old_value=None,
        new_value=f"/api/v1/products/{image.product_id}/images/{image.id}/content",
        previous_snapshot_id=None,
        current_snapshot_id=image.first_snapshot_id,
        comparison_batch=f"image:{image.id}",
    )
    try:
        created_count = persist_candidates(session, image.product_id, [candidate], detected_at)
        target.last_error_code = None
        target.updated_at = detected_at
        session.commit()
        return {"status": "processed", "created": created_count}
    except IntegrityError:
        session.rollback()
        mark_monitoring_error(session, image.product_id, "IMAGE_EVENT_INTEGRITY_ERROR")
        return {"status": "failed", "reason": "image_event_integrity_error"}


def change_event_to_dict(session: Session, event: ProductChangeEvent) -> dict[str, object]:
    product = session.get(Product, event.product_id)
    latest = latest_snapshot(session, event.product_id) if product else None
    return {
        "id": event.id,
        "product_id": event.product_id,
        "source": event.source,
        "previous_snapshot_id": event.previous_snapshot_id,
        "current_snapshot_id": event.current_snapshot_id,
        "change_type": event.change_type,
        "field_path": event.field_path,
        "old_value": event.old_value,
        "new_value": event.new_value,
        "reliable_numeric_delta": event.reliable_numeric_delta,
        "numeric_delta_kind": event.numeric_delta_kind,
        "detected_at": utc_iso(event.detected_at),
        "comparison_batch": event.comparison_batch,
        "product": {
            "id": product.id if product else event.product_id,
            "platform": product.platform if product else "UNKNOWN",
            "external_product_id": product.external_product_id if product else "",
            "canonical_url": product.canonical_url if product else "",
            "title": latest.title if latest else None,
            "store": latest.store if latest else None,
            "cover_image_url": cover_image_url(session, event.product_id) if product else None,
        },
    }


def list_change_events(
    session: Session,
    *,
    product_id: int | None = None,
    change_type: str | None = None,
    time_range: str = "all",
    page: int = 1,
    page_size: int = 50,
) -> dict[str, object]:
    query = select(ProductChangeEvent)
    count_query = select(func.count(ProductChangeEvent.id))
    filters = []
    if product_id is not None:
        filters.append(ProductChangeEvent.product_id == product_id)
    if change_type:
        if change_type not in SUPPORTED_CHANGE_TYPES:
            raise HTTPException(status_code=422, detail={"code": "unsupported_change_type"})
        filters.append(ProductChangeEvent.change_type == change_type)
    if time_range == "today":
        start = utc_now().replace(hour=0, minute=0, second=0, microsecond=0)
        filters.append(ProductChangeEvent.detected_at >= start)
    elif time_range == "7d":
        filters.append(ProductChangeEvent.detected_at >= utc_now() - timedelta(days=7))
    elif time_range != "all":
        raise HTTPException(status_code=422, detail={"code": "unsupported_time_range"})
    for item in filters:
        query = query.where(item)
        count_query = count_query.where(item)
    total = int(session.scalar(count_query) or 0)
    events = session.scalars(
        query.order_by(ProductChangeEvent.detected_at.desc(), ProductChangeEvent.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {
        "items": [change_event_to_dict(session, event) for event in events],
        "page": page,
        "page_size": page_size,
        "total": total,
        "change_types": sorted(SUPPORTED_CHANGE_TYPES),
    }


def event_image_to_public_dict(image: ProductImage, created: bool | None = None) -> dict[str, object]:
    return image_to_public_dict(image, created=created)
