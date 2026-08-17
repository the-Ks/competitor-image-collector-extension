from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.product import Product, ProductSnapshot
from app.schemas.taobao_visible_product import (
    TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION,
    TaobaoVisibleProductPayload,
)

MAX_TAOBAO_PAYLOAD_BYTES = 64 * 1024
SUPPORTED_PLATFORM = "TAOBAO"
SUPPORTED_SCHEMA = "taobao-visible-product.v1"
SUPPORTED_SELECTOR_CONTRACT = "taobao-selector-contract.v1"
SUPPORTED_CONTEXT_CONTRACT = TAOBAO_SNAPSHOT_CONTEXT_SCHEMA_VERSION
CONTEXT_STATUS_KNOWN = "KNOWN"
CONTEXT_STATUS_UNKNOWN = "UNKNOWN"

FORBIDDEN_KEY_PATTERN = re.compile(
    r"(?:^|_)(?:cookie|authorization|tokens?|password|passwd|secret|localstorage|sessionstorage|storage|headers?|profile|dom|html|innerhtml|outerhtml|xpath|csspath|css_path|classes?|classname|class_name|evidence|evidenceid|evidence_id|score|fingerprint|candidate|candidatecount|candidate_count)(?:_|$)",
    re.IGNORECASE,
)
FORBIDDEN_STRING_PATTERN = re.compile(
    r"<html|<body|<script|</[a-z][^>]*>|document\.cookie|localStorage|sessionStorage|authorization\s*:|bearer\s+[a-z0-9._-]+|access[_-]?token=|auth[_-]?token=|password=|passwd=",
    re.IGNORECASE,
)
DYNAMIC_CLASS_PATTERN = re.compile(r"\b[a-z][a-z0-9_-]*--[a-z0-9_-]{6,}\b", re.IGNORECASE)


def reject_sensitive_content(value: Any) -> None:
    violations: list[str] = []

    def visit(node: Any, path: str) -> None:
        if node is None:
            return
        if isinstance(node, list):
            for index, item in enumerate(node):
                visit(item, f"{path}[{index}]")
            return
        if isinstance(node, dict):
            for key, child in node.items():
                next_path = f"{path}.{key}" if path else str(key)
                if FORBIDDEN_KEY_PATTERN.search(str(key)):
                    violations.append(f"forbidden_key:{next_path}")
                visit(child, next_path)
            return
        if isinstance(node, str):
            if FORBIDDEN_STRING_PATTERN.search(node):
                violations.append(f"forbidden_string:{path}")
            if DYNAMIC_CLASS_PATTERN.search(node):
                violations.append(f"forbidden_dynamic_class:{path}")

    visit(value, "")
    if violations:
        raise ValueError(", ".join(sorted(set(violations))))


def canonical_payload_json(payload: TaobaoVisibleProductPayload) -> str:
    data = payload.model_dump(mode="json")
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def payload_sha256(canonical_payload: str) -> str:
    return hashlib.sha256(canonical_payload.encode("utf-8")).hexdigest()


def encode_json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def decode_json(value: str) -> Any:
    return json.loads(value) if value else []


def stable_hash(value: Any) -> str:
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def normalized_selected_options(payload: TaobaoVisibleProductPayload) -> list[dict[str, str]]:
    context = payload.capture_context
    if context is None or context.status != CONTEXT_STATUS_KNOWN:
        return []
    seen: set[tuple[str, str]] = set()
    output: list[dict[str, str]] = []
    for option in context.selected_options:
        key = (option.name, option.value)
        if key in seen:
            continue
        seen.add(key)
        output.append({"name": option.name, "value": option.value})
    return sorted(output, key=lambda item: (item["name"], item["value"]))


def comparison_context_for_payload(payload: TaobaoVisibleProductPayload) -> dict[str, Any]:
    selected_options = normalized_selected_options(payload)
    status = CONTEXT_STATUS_KNOWN if selected_options else CONTEXT_STATUS_UNKNOWN
    signature_payload = {
        "platform": payload.platform,
        "product_id": payload.product_id,
        "payload_schema_version": payload.schema_version,
        "source": payload.source,
        "selector_contract_version": payload.selector_contract_version,
        "context_status": status,
        "selected_options": selected_options,
    }
    return {
        "comparison_context_contract_version": SUPPORTED_CONTEXT_CONTRACT,
        "context_status": status,
        "selected_options": selected_options,
        "context_signature": stable_hash(signature_payload) if status == CONTEXT_STATUS_KNOWN else None,
    }


def store_taobao_product_snapshot(
    session: Session,
    payload: TaobaoVisibleProductPayload,
    received_at: datetime | None = None,
) -> tuple[Product, ProductSnapshot, bool]:
    server_received_at = received_at or datetime.now(timezone.utc)
    canonical_payload = canonical_payload_json(payload)
    digest = payload_sha256(canonical_payload)

    product = session.scalar(
        select(Product).where(
            Product.platform == SUPPORTED_PLATFORM,
            Product.external_product_id == payload.product_id,
        )
    )
    if product is None:
        product = Product(
            platform=SUPPORTED_PLATFORM,
            external_product_id=payload.product_id,
            canonical_url=payload.canonical_url,
            first_seen_at=server_received_at,
            last_seen_at=server_received_at,
        )
        session.add(product)
        session.flush()
    else:
        product.canonical_url = payload.canonical_url
        product.last_seen_at = server_received_at
        session.flush()

    existing = session.scalar(
        select(ProductSnapshot).where(
            ProductSnapshot.product_id == product.id,
            ProductSnapshot.payload_sha256 == digest,
        )
    )
    if existing is not None:
        session.commit()
        return product, existing, False

    comparison_context = comparison_context_for_payload(payload)
    snapshot = ProductSnapshot(
        product_id=product.id,
        schema_version=payload.schema_version,
        selector_contract_version=payload.selector_contract_version,
        source_captured_at=payload.captured_at,
        server_received_at=server_received_at,
        payload_sha256=digest,
        canonical_payload=canonical_payload,
        title=payload.product.title,
        store=payload.product.store_display,
        current_price_text=payload.product.current_price_display,
        original_price_text=payload.product.original_price_display,
        sales_text=payload.product.sales_display,
        inventory_text=payload.product.stock_display,
        promotion_texts=encode_json(payload.product.promotion_texts),
        parameters=encode_json([item.model_dump(mode="json") for item in payload.parameters]),
        review_state=payload.reviews.state,
        review_summary_text=payload.reviews.summary_display,
        visible_comments=encode_json(payload.reviews.visible_contents),
        comparison_context_contract_version=comparison_context["comparison_context_contract_version"],
        context_status=comparison_context["context_status"],
        selected_options=encode_json(comparison_context["selected_options"]),
        context_signature=comparison_context["context_signature"],
    )
    session.add(snapshot)
    session.commit()
    session.refresh(product)
    session.refresh(snapshot)
    return product, snapshot, True


def snapshot_to_safe_dict(snapshot: ProductSnapshot) -> dict[str, Any]:
    return {
        "id": snapshot.id,
        "schema_version": snapshot.schema_version,
        "selector_contract_version": snapshot.selector_contract_version,
        "source_captured_at": snapshot.source_captured_at.isoformat(),
        "server_received_at": snapshot.server_received_at.isoformat(),
        "payload_sha256": snapshot.payload_sha256,
        "title": snapshot.title,
        "store": snapshot.store,
        "current_price_text": snapshot.current_price_text,
        "original_price_text": snapshot.original_price_text,
        "sales_text": snapshot.sales_text,
        "inventory_text": snapshot.inventory_text,
        "promotion_texts": decode_json(snapshot.promotion_texts),
        "parameters": decode_json(snapshot.parameters),
        "reviews": {
            "state": snapshot.review_state,
            "summary_display": snapshot.review_summary_text,
            "visible_contents": decode_json(snapshot.visible_comments),
        },
        "comparison_context": {
            "contract_version": snapshot.comparison_context_contract_version,
            "status": snapshot.context_status,
        },
    }
