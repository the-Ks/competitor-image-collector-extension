from __future__ import annotations

import hashlib
import json
import secrets
from datetime import date, datetime, time, timedelta, timezone
from typing import Any
from urllib.parse import parse_qs, urlparse

from fastapi import HTTPException
from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.time import as_utc, utc_iso
from app.models.product import CollectionTask, Product, ProductMonitoringTarget, ProductSnapshot
from app.schemas.collection_tasks import (
    CollectionScope,
    CollectionTaskClaimRequest,
    CollectionTaskCompleteRequest,
    CollectionTaskCreateRequest,
    CollectionTaskLinkCreateRequest,
    CollectionTaskFailRequest,
    TASK_CLAIM_EXECUTOR,
    TASK_CLAIM_SCHEMA,
    TASK_IMAGE_CATEGORIES,
    TASK_PLATFORM_TAOBAO,
    TASK_TYPE_TAOBAO_SNAPSHOT,
)
from app.services.product_changes import MONITORING_ACTIVE, create_monitoring_target, set_monitoring_status
from app.services.taobao_snapshots import decode_json, encode_json

TASK_STATUS_PENDING = "PENDING"
TASK_STATUS_LEASED = "LEASED"
TASK_STATUS_SUCCEEDED = "SUCCEEDED"
TASK_STATUS_RETRYABLE_FAILED = "RETRYABLE_FAILED"
TASK_STATUS_BLOCKED = "BLOCKED"
TASK_STATUS_CANCELLED = "CANCELLED"
DUPLICATE_TASK_MERGED = "DUPLICATE_TASK_MERGED"
TASK_STATUSES = (
    TASK_STATUS_PENDING,
    TASK_STATUS_LEASED,
    TASK_STATUS_SUCCEEDED,
    TASK_STATUS_RETRYABLE_FAILED,
    TASK_STATUS_BLOCKED,
    TASK_STATUS_CANCELLED,
)
ACTIVE_TASK_STATUSES = (TASK_STATUS_PENDING, TASK_STATUS_LEASED)
RETRYABLE_TASK_STATUSES = (TASK_STATUS_RETRYABLE_FAILED, TASK_STATUS_BLOCKED)
LEASE_DURATION = timedelta(minutes=20)
DEFAULT_MAX_ATTEMPTS = 3
MAX_TASK_TARGET_URL_LENGTH = 2048
USER_ACTION_REQUIRED_FAILURE_CODES = frozenset(
    {
        "LOGIN_REQUIRED",
        "RISK_CONTROL",
        "PERMISSION_DENIED",
        "UNSUPPORTED_PAGE",
        "INCOMPLETE_PAGE",
    }
)
RETRYABLE_FAILURE_CODES = frozenset(
    {
        "PAGE_NOT_READY",
        "BRIDGE_UNREACHABLE",
        "TASK_TIMEOUT",
        "STALE_TARGET",
        "SYSTEM_UNAVAILABLE",
        "NETWORK_ERROR",
        "PRODUCT_SAVE_FAILED",
        "IMAGE_UPLOAD_FAILED",
        "TASK_LEASE_LOST",
        "UNKNOWN_FAILURE",
    }
)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def supported_scope(scope: CollectionScope) -> dict[str, Any]:
    return {
        "product_data": True,
        "image_categories": list(TASK_IMAGE_CATEGORIES),
    }


def normalize_schedule(value: datetime | None, now: datetime) -> datetime:
    normalized = as_utc(value or now)
    assert normalized is not None
    return normalized


def active_dedupe_key(task_type: str, platform: str, product_id: int | str, scope: str) -> str:
    """Build the identity for the one active check allowed per product.

    The scheduled time is intentionally not part of this key. A manual check and
    a daily scheduled check for the same product must share one queue entry while
    that entry is pending or leased.
    """
    document = {
        "platform": platform,
        "product_id": str(product_id),
        "scope": json.loads(scope),
        "task_type": task_type,
    }
    encoded = json.dumps(document, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def release_dedupe_key(task: CollectionTask, now: datetime) -> None:
    task.dedupe_key = hashlib.sha256(
        f"{task.dedupe_key}:terminal:{task.id}:{now.isoformat()}".encode("utf-8")
    ).hexdigest()


def failure_code_is_retryable(error_code: str) -> bool:
    """Keep retry policy server-owned; extension input is only a failure report."""
    if error_code in USER_ACTION_REQUIRED_FAILURE_CODES:
        return False
    return error_code in RETRYABLE_FAILURE_CODES


def task_product_summary(task: CollectionTask) -> dict[str, Any]:
    product = task.product
    latest = product.snapshots[0] if product and product.snapshots else None
    return {
        "id": product.id if product else None,
        "external_product_id": product.external_product_id if product else task.target_external_product_id,
        "title": latest.title if latest else None,
        "store": latest.store if latest else None,
    }


def task_to_dict(task: CollectionTask, *, include_lease_token: bool = False) -> dict[str, Any]:
    result = decode_json(task.result_summary) if task.result_summary else None
    return {
        "id": task.id,
        "task_type": task.task_type,
        "platform": task.platform,
        "product_id": task.product.external_product_id if task.product else task.target_external_product_id,
        "product_internal_id": task.product_id,
        "target_product_id": task.target_external_product_id,
        "product": task_product_summary(task),
        "monitoring_target_id": task.monitoring_target_id,
        "target_url": task.target_url,
        "collection_scope": decode_json(task.collection_scope),
        "status": task.status,
        "scheduled_for": utc_iso(task.scheduled_for),
        "available_at": utc_iso(task.available_at),
        "lease_token": task.lease_token if include_lease_token else None,
        "lease_expires_at": utc_iso(task.lease_expires_at),
        "attempt_count": task.attempt_count,
        "max_attempts": task.max_attempts,
        "last_error_code": task.last_error_code,
        "last_error_message": task.last_error_message,
        "result_snapshot_id": task.result_snapshot_id,
        "result": result,
        "created_at": utc_iso(task.created_at),
        "updated_at": utc_iso(task.updated_at),
        "completed_at": utc_iso(task.completed_at),
    }


def latest_collection_task_for_product(
    session: Session,
    *,
    product_id: int,
    external_product_id: str,
) -> CollectionTask | None:
    identity_filter = or_(
        CollectionTask.product_id == product_id,
        CollectionTask.target_external_product_id == external_product_id,
    )
    active = session.scalar(
        select(CollectionTask)
        .where(identity_filter, CollectionTask.status.in_(ACTIVE_TASK_STATUSES))
        .order_by(
            (CollectionTask.status == TASK_STATUS_LEASED).desc(),
            CollectionTask.created_at.asc(),
            CollectionTask.id.asc(),
        )
        .limit(1)
    )
    if active is not None:
        return active
    return session.scalar(
        select(CollectionTask)
        .where(identity_filter)
        .order_by(CollectionTask.updated_at.desc(), CollectionTask.id.desc())
        .limit(1)
    )


def collection_task_summary(task: CollectionTask | None) -> dict[str, Any] | None:
    if task is None:
        return None
    return {
        "id": task.id,
        "status": task.status,
        "scheduled_for": utc_iso(task.scheduled_for),
        "created_at": utc_iso(task.created_at),
        "updated_at": utc_iso(task.updated_at),
        "completed_at": utc_iso(task.completed_at),
        "last_error_code": task.last_error_code,
    }


def get_collection_task(session: Session, task_id: int) -> CollectionTask:
    recover_expired_leases(session, utc_now())
    session.commit()
    task = session.get(CollectionTask, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail={"code": "collection_task_not_found"})
    return task


def validate_taobao_task_url(raw_url: str) -> str:
    if not isinstance(raw_url, str) or not raw_url or len(raw_url) > MAX_TASK_TARGET_URL_LENGTH:
        raise HTTPException(status_code=422, detail={"code": "invalid_taobao_target_url", "message": "请输入完整的淘宝商品链接"})
    if raw_url != raw_url.strip() or any(char.isspace() for char in raw_url):
        raise HTTPException(status_code=422, detail={"code": "invalid_taobao_target_url", "message": "请输入不带空格的完整淘宝商品链接"})
    parsed = urlparse(raw_url)
    if parsed.scheme != "https" or parsed.hostname != "item.taobao.com" or parsed.path.lower() != "/item.htm":
        raise HTTPException(status_code=422, detail={"code": "invalid_taobao_target_url", "message": "仅支持完整 HTTPS 淘宝商品链接"})
    values = parse_qs(parsed.query, keep_blank_values=True).get("id", [])
    if len(values) != 1 or not values[0].isdigit() or not 5 <= len(values[0]) <= 80:
        raise HTTPException(status_code=422, detail={"code": "invalid_taobao_target_url", "message": "淘宝商品链接缺少有效商品 ID"})
    return raw_url


def taobao_product_id_from_task_url(raw_url: str) -> str:
    validate_taobao_task_url(raw_url)
    return parse_qs(urlparse(raw_url).query, keep_blank_values=True)["id"][0]


def _active_monitoring_target(session: Session, product: Product) -> ProductMonitoringTarget:
    target = session.scalar(select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == product.id))
    if target is None:
        return create_monitoring_target(session, product)
    if target.status != MONITORING_ACTIVE:
        return set_monitoring_status(session, product, MONITORING_ACTIVE)
    return target


def active_task_for_product(
    session: Session,
    *,
    platform: str,
    task_type: str,
    target_external_product_id: str,
    exclude_task_id: int | None = None,
) -> CollectionTask | None:
    query = select(CollectionTask).where(
        CollectionTask.platform == platform,
        CollectionTask.task_type == task_type,
        CollectionTask.target_external_product_id == str(target_external_product_id),
        CollectionTask.status.in_(ACTIVE_TASK_STATUSES),
    )
    if exclude_task_id is not None:
        query = query.where(CollectionTask.id != exclude_task_id)
    return session.scalar(
        query.order_by(
            (CollectionTask.status == TASK_STATUS_LEASED).desc(),
            CollectionTask.created_at.asc(),
            CollectionTask.id.asc(),
        ).limit(1)
    )


def _create_collection_task(
    session: Session,
    *,
    product: Product | None,
    target_external_product_id: str,
    target_url: str,
    payload: CollectionTaskCreateRequest,
    monitoring_target: ProductMonitoringTarget | None,
) -> tuple[CollectionTask, bool]:
    now = utc_now()
    scheduled_for = normalize_schedule(payload.scheduled_for, now)
    available_at = scheduled_for if scheduled_for > now else now
    scope_json = encode_json(supported_scope(payload.collection_scope))
    existing = active_task_for_product(
        session,
        platform=TASK_PLATFORM_TAOBAO,
        task_type=payload.task_type,
        target_external_product_id=target_external_product_id,
    )
    if existing is not None:
        return existing, False
    dedupe_key = active_dedupe_key(payload.task_type, TASK_PLATFORM_TAOBAO, target_external_product_id, scope_json)
    existing = session.scalar(
        select(CollectionTask).where(
            CollectionTask.dedupe_key == dedupe_key,
            CollectionTask.status.in_(ACTIVE_TASK_STATUSES),
        ).limit(1)
    )
    if existing is not None:
        return existing, False
    task = CollectionTask(
        task_type=payload.task_type,
        platform=TASK_PLATFORM_TAOBAO,
        product_id=product.id if product else None,
        target_external_product_id=target_external_product_id,
        monitoring_target_id=monitoring_target.id if monitoring_target else None,
        target_url=target_url,
        collection_scope=scope_json,
        status=TASK_STATUS_PENDING,
        scheduled_for=scheduled_for,
        available_at=available_at,
        lease_token=None,
        lease_expires_at=None,
        attempt_count=0,
        max_attempts=DEFAULT_MAX_ATTEMPTS,
        dedupe_key=dedupe_key,
        last_error_code=None,
        last_error_message=None,
        result_snapshot_id=None,
        result_summary=None,
        created_at=now,
        updated_at=now,
        completed_at=None,
    )
    session.add(task)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        existing = active_task_for_product(
            session,
            platform=TASK_PLATFORM_TAOBAO,
            task_type=payload.task_type,
            target_external_product_id=target_external_product_id,
        )
        if existing is None:
            raise
        return existing, False
    session.refresh(task)
    return task, True


def create_collection_task(
    session: Session,
    product: Product,
    payload: CollectionTaskCreateRequest,
) -> tuple[CollectionTask, bool]:
    if product.platform != TASK_PLATFORM_TAOBAO:
        raise HTTPException(status_code=422, detail={"code": "unsupported_platform"})
    existing = active_task_for_product(
        session,
        platform=TASK_PLATFORM_TAOBAO,
        task_type=payload.task_type,
        target_external_product_id=product.external_product_id,
    )
    if existing is not None:
        return existing, False
    if not product.last_successful_page_url:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "missing_last_successful_page_url",
                "message": "缺少完整采集链接，请先通过插件成功保存一次商品",
            },
        )

    monitoring_target = session.scalar(
        select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == product.id)
    )
    if monitoring_target is None or monitoring_target.status != MONITORING_ACTIVE:
        raise HTTPException(
            status_code=409,
            detail={"code": "monitoring_required", "message": "请先加入监控后再创建采集任务"},
        )

    return _create_collection_task(
        session,
        product=product,
        target_external_product_id=product.external_product_id,
        target_url=product.last_successful_page_url,
        payload=payload,
        monitoring_target=monitoring_target,
    )


def local_day_bounds(local_date: date | None = None) -> tuple[date, datetime, datetime]:
    if local_date is None:
        local_date = datetime.now().astimezone().date()
    local_start = datetime.combine(local_date, time.min).astimezone()
    local_end = local_start + timedelta(days=1)
    start_utc = as_utc(local_start)
    end_utc = as_utc(local_end)
    assert start_utc is not None and end_utc is not None
    return local_date, start_utc, end_utc


def schedule_daily_collection_tasks(
    session: Session,
    *,
    local_date: date | None = None,
) -> dict[str, Any]:
    run_date, day_start_utc, day_end_utc = local_day_bounds(local_date)
    products = session.scalars(
        select(Product)
        .join(ProductMonitoringTarget, ProductMonitoringTarget.product_id == Product.id)
        .where(
            Product.platform == TASK_PLATFORM_TAOBAO,
            ProductMonitoringTarget.status == MONITORING_ACTIVE,
            Product.last_successful_page_url.is_not(None),
        )
        .order_by(Product.id.asc())
    ).all()
    created_tasks: list[CollectionTask] = []
    existing_count = 0
    for product in products:
        existing = session.scalar(
            select(CollectionTask)
            .where(
                CollectionTask.platform == TASK_PLATFORM_TAOBAO,
                CollectionTask.task_type == TASK_TYPE_TAOBAO_SNAPSHOT,
                CollectionTask.target_external_product_id == product.external_product_id,
                CollectionTask.scheduled_for >= day_start_utc,
                CollectionTask.scheduled_for < day_end_utc,
            )
            .order_by(CollectionTask.id.asc())
            .limit(1)
        )
        if existing is not None:
            existing_count += 1
            continue
        task, created = _create_collection_task(
            session,
            product=product,
            target_external_product_id=product.external_product_id,
            target_url=product.last_successful_page_url,
            payload=CollectionTaskCreateRequest(scheduled_for=day_start_utc),
            monitoring_target=product.monitoring_target,
        )
        if created:
            created_tasks.append(task)
        else:
            existing_count += 1
    return {
        "run_date": run_date.isoformat(),
        "target_count": len(products),
        "created_count": len(created_tasks),
        "existing_count": existing_count,
        "tasks": created_tasks,
    }


def create_collection_task_from_url(
    session: Session,
    payload: CollectionTaskLinkCreateRequest,
) -> tuple[CollectionTask, bool]:
    raw_url = validate_taobao_task_url(payload.target_url)
    external_product_id = taobao_product_id_from_task_url(raw_url)
    product = session.scalar(
        select(Product).where(
            Product.platform == TASK_PLATFORM_TAOBAO,
            Product.external_product_id == external_product_id,
        )
    )
    monitoring_target = _active_monitoring_target(session, product) if product else None
    existing = active_task_for_product(
        session,
        platform=TASK_PLATFORM_TAOBAO,
        task_type=payload.task_type,
        target_external_product_id=external_product_id,
    )
    if existing is not None:
        return existing, False
    create_payload = CollectionTaskCreateRequest(
        task_type=payload.task_type,
        scheduled_for=payload.scheduled_for,
        collection_scope=payload.collection_scope,
    )
    return _create_collection_task(
        session,
        product=product,
        target_external_product_id=external_product_id,
        target_url=raw_url,
        payload=create_payload,
        monitoring_target=monitoring_target,
    )


def bind_collection_tasks_to_product(session: Session, product: Product) -> list[int]:
    tasks = session.scalars(
        select(CollectionTask).where(
            CollectionTask.platform == TASK_PLATFORM_TAOBAO,
            CollectionTask.target_external_product_id == product.external_product_id,
            CollectionTask.product_id.is_(None),
            CollectionTask.status.in_(ACTIVE_TASK_STATUSES),
        )
    ).all()
    if not tasks:
        return []
    monitoring_target = _active_monitoring_target(session, product)
    bound_ids: list[int] = []
    for task in tasks:
        task.product_id = product.id
        task.monitoring_target_id = monitoring_target.id
        task.updated_at = utc_now()
        bound_ids.append(task.id)
    session.commit()
    return bound_ids


def recover_expired_leases(session: Session, now: datetime) -> None:
    session.execute(
        update(CollectionTask)
        .where(
            CollectionTask.status == TASK_STATUS_LEASED,
            CollectionTask.lease_expires_at.is_not(None),
            CollectionTask.lease_expires_at <= now,
        )
        .values(
            status=TASK_STATUS_PENDING,
            lease_token=None,
            lease_expires_at=None,
            updated_at=now,
        )
    )


def cancel_pending_duplicate_tasks(session: Session, task: CollectionTask, now: datetime) -> None:
    if not task.target_external_product_id:
        return
    duplicates = session.scalars(
        select(CollectionTask).where(
            CollectionTask.id != task.id,
            CollectionTask.platform == task.platform,
            CollectionTask.task_type == task.task_type,
            CollectionTask.target_external_product_id == task.target_external_product_id,
            CollectionTask.status == TASK_STATUS_PENDING,
        )
    ).all()
    for duplicate in duplicates:
        duplicate.status = TASK_STATUS_CANCELLED
        duplicate.lease_token = None
        duplicate.lease_expires_at = None
        duplicate.last_error_code = DUPLICATE_TASK_MERGED
        duplicate.last_error_message = "同一商品已有检查任务，已合并重复队列"
        duplicate.completed_at = now
        duplicate.updated_at = now
        release_dedupe_key(duplicate, now)


def claim_collection_task(
    session: Session,
    payload: CollectionTaskClaimRequest,
) -> CollectionTask | None:
    if payload.schema_ != TASK_CLAIM_SCHEMA or payload.executor != TASK_CLAIM_EXECUTOR:
        raise HTTPException(status_code=422, detail={"code": "unsupported_task_claim_contract"})
    if TASK_PLATFORM_TAOBAO not in payload.platforms or TASK_TYPE_TAOBAO_SNAPSHOT not in payload.task_types:
        return None

    now = utc_now()
    recover_expired_leases(session, now)
    lease_token = secrets.token_urlsafe(32)
    lease_expires_at = now + LEASE_DURATION
    candidate_id = (
        select(CollectionTask.id)
        .where(
            CollectionTask.status == TASK_STATUS_PENDING,
            CollectionTask.platform == TASK_PLATFORM_TAOBAO,
            CollectionTask.task_type == TASK_TYPE_TAOBAO_SNAPSHOT,
            CollectionTask.available_at <= now,
        )
        .order_by(CollectionTask.available_at.asc(), CollectionTask.scheduled_for.asc(), CollectionTask.created_at.asc(), CollectionTask.id.asc())
        .limit(1)
        .scalar_subquery()
    )
    result = session.execute(
        update(CollectionTask)
        .where(
            CollectionTask.id == candidate_id,
            CollectionTask.status == TASK_STATUS_PENDING,
            CollectionTask.available_at <= now,
        )
        .values(
            status=TASK_STATUS_LEASED,
            lease_token=lease_token,
            lease_expires_at=lease_expires_at,
            attempt_count=CollectionTask.attempt_count + 1,
            updated_at=now,
        )
    )
    if result.rowcount != 1:
        session.commit()
        return None
    task = session.scalar(select(CollectionTask).where(CollectionTask.lease_token == lease_token))
    if task is not None:
        cancel_pending_duplicate_tasks(session, task, now)
    session.commit()
    if task is not None:
        session.refresh(task)
    return task


def ensure_leased_by_token(task: CollectionTask, lease_token: str) -> None:
    if task.status != TASK_STATUS_LEASED:
        raise HTTPException(status_code=409, detail={"code": "task_not_leased"})
    if not secrets.compare_digest(task.lease_token or "", lease_token):
        raise HTTPException(status_code=409, detail={"code": "lease_mismatch"})


def renew_collection_task(session: Session, task_id: int, lease_token: str) -> CollectionTask:
    now = utc_now()
    task = session.get(CollectionTask, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail={"code": "collection_task_not_found"})
    if task.status != TASK_STATUS_LEASED:
        raise HTTPException(status_code=409, detail={"code": "task_not_leased"})
    if not secrets.compare_digest(task.lease_token or "", lease_token):
        raise HTTPException(status_code=409, detail={"code": "lease_mismatch"})
    if task.lease_expires_at is None or (as_utc(task.lease_expires_at) or now) <= now:
        task.status = TASK_STATUS_PENDING
        task.lease_token = None
        task.lease_expires_at = None
        task.updated_at = now
        session.commit()
        raise HTTPException(status_code=409, detail={"code": "lease_expired"})
    task.lease_expires_at = now + LEASE_DURATION
    task.updated_at = now
    session.commit()
    session.refresh(task)
    return task


def complete_collection_task(
    session: Session,
    task_id: int,
    payload: CollectionTaskCompleteRequest,
) -> tuple[CollectionTask, bool]:
    task = get_collection_task(session, task_id)
    if task.status == TASK_STATUS_SUCCEEDED:
        return task, True
    ensure_leased_by_token(task, payload.lease_token)
    expected_product_id = task.target_external_product_id or (task.product.external_product_id if task.product else None)
    if payload.result.product_id != expected_product_id:
        raise HTTPException(status_code=409, detail={"code": "task_product_mismatch"})
    if payload.result.snapshot_id is not None:
        snapshot = session.get(ProductSnapshot, payload.result.snapshot_id)
        if snapshot is None or (task.product_id is not None and snapshot.product_id != task.product_id):
            raise HTTPException(status_code=409, detail={"code": "task_snapshot_mismatch"})
        if task.product_id is None:
            product = session.scalar(
                select(Product).where(
                    Product.id == snapshot.product_id,
                    Product.platform == TASK_PLATFORM_TAOBAO,
                    Product.external_product_id == expected_product_id,
                )
            )
            if product is None:
                raise HTTPException(status_code=409, detail={"code": "task_product_not_bound"})
            task.product_id = product.id
            target = session.scalar(select(ProductMonitoringTarget).where(ProductMonitoringTarget.product_id == product.id))
            task.monitoring_target_id = target.id if target else task.monitoring_target_id
    elif task.product_id is None:
        raise HTTPException(status_code=409, detail={"code": "task_product_not_bound"})

    now = utc_now()
    task.status = TASK_STATUS_SUCCEEDED
    task.lease_token = None
    task.lease_expires_at = None
    task.result_snapshot_id = payload.result.snapshot_id
    task.result_summary = encode_json(payload.result.model_dump(mode="json"))
    task.last_error_code = None
    task.last_error_message = None
    task.completed_at = now
    task.updated_at = now
    session.flush()
    release_dedupe_key(task, now)
    session.commit()
    session.refresh(task)
    return task, False


def fail_collection_task(
    session: Session,
    task_id: int,
    payload: CollectionTaskFailRequest,
) -> CollectionTask:
    task = get_collection_task(session, task_id)
    ensure_leased_by_token(task, payload.lease_token)
    now = utc_now()
    status = (
        TASK_STATUS_RETRYABLE_FAILED
        if failure_code_is_retryable(payload.error_code) and task.attempt_count < task.max_attempts
        else TASK_STATUS_BLOCKED
    )
    task.status = status
    task.lease_token = None
    task.lease_expires_at = None
    task.last_error_code = payload.error_code
    task.last_error_message = payload.message
    task.updated_at = now
    task.completed_at = None
    session.flush()
    release_dedupe_key(task, now)
    session.commit()
    session.refresh(task)
    return task


def retry_collection_task(session: Session, task_id: int) -> CollectionTask:
    task = get_collection_task(session, task_id)
    if task.status not in RETRYABLE_TASK_STATUSES:
        raise HTTPException(status_code=409, detail={"code": "task_not_retryable"})
    was_blocked = task.status == TASK_STATUS_BLOCKED
    product_key = task.target_external_product_id or task.product_id
    if product_key is None:
        raise HTTPException(status_code=409, detail={"code": "task_product_not_bound"})
    active_key = active_dedupe_key(task.task_type, task.platform, product_key, task.collection_scope)
    conflict = active_task_for_product(
        session,
        platform=task.platform,
        task_type=task.task_type,
        target_external_product_id=str(product_key),
        exclude_task_id=task.id,
    )
    if conflict is not None:
        raise HTTPException(status_code=409, detail={"code": "active_task_exists"})
    now = utc_now()
    task.status = TASK_STATUS_PENDING
    task.dedupe_key = active_key
    task.available_at = now
    task.lease_token = None
    task.lease_expires_at = None
    if was_blocked:
        task.attempt_count = 0
    task.last_error_code = None
    task.last_error_message = None
    task.result_snapshot_id = None
    task.result_summary = None
    task.completed_at = None
    task.updated_at = now
    session.commit()
    session.refresh(task)
    return task


def cancel_collection_task(session: Session, task_id: int) -> CollectionTask:
    task = get_collection_task(session, task_id)
    if task.status not in (TASK_STATUS_PENDING, *RETRYABLE_TASK_STATUSES):
        raise HTTPException(status_code=409, detail={"code": "task_not_cancellable"})
    now = utc_now()
    task.status = TASK_STATUS_CANCELLED
    task.updated_at = now
    task.completed_at = now
    session.flush()
    release_dedupe_key(task, now)
    session.commit()
    session.refresh(task)
    return task


def list_collection_tasks(
    session: Session,
    *,
    status: str | None,
    product_id: int | None,
    page: int,
    page_size: int,
) -> dict[str, Any]:
    if status is not None and status not in TASK_STATUSES:
        raise HTTPException(status_code=422, detail={"code": "invalid_task_status"})
    recover_expired_leases(session, utc_now())
    session.commit()
    filters = []
    if status is not None:
        filters.append(CollectionTask.status == status)
    if product_id is not None:
        filters.append(CollectionTask.product_id == product_id)
    visibility_filters = [
        *filters,
        or_(
            CollectionTask.last_error_code.is_(None),
            CollectionTask.last_error_code != DUPLICATE_TASK_MERGED,
        ),
    ]
    active_tasks = session.scalars(
        select(CollectionTask)
        .where(*visibility_filters, CollectionTask.status.in_(ACTIVE_TASK_STATUSES))
        .order_by(
            (CollectionTask.status == TASK_STATUS_LEASED).desc(),
            CollectionTask.created_at.asc(),
            CollectionTask.id.asc(),
        )
    ).all()
    duplicate_active_ids: list[int] = []
    seen_active_products: set[tuple[str, str, str]] = set()
    for task in active_tasks:
        product_identity = task.target_external_product_id or (
            f"internal:{task.product_id}" if task.product_id is not None else f"task:{task.id}"
        )
        identity = (task.platform, task.task_type, product_identity)
        if identity in seen_active_products:
            duplicate_active_ids.append(task.id)
        else:
            seen_active_products.add(identity)
    if duplicate_active_ids:
        visibility_filters.append(CollectionTask.id.not_in(duplicate_active_ids))

    total = int(session.scalar(select(func.count(CollectionTask.id)).where(*visibility_filters)) or 0)
    page_tasks = session.scalars(
        select(CollectionTask)
        .where(*visibility_filters)
        .order_by(CollectionTask.scheduled_for.asc(), CollectionTask.created_at.asc(), CollectionTask.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {
        "items": [task_to_dict(task) for task in page_tasks],
        "page": page,
        "page_size": page_size,
        "total": total,
    }
