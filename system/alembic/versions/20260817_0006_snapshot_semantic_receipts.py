"""Add semantic snapshot identity and duplicate receive timestamps.

Revision ID: 20260817_0006
Revises: 20260817_0005
Create Date: 2026-08-17
"""

from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260817_0006"
down_revision: str | None = "20260817_0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _text(value: object) -> str | None:
    if value is None:
        return None
    normalized = unicodedata.normalize("NFKC", str(value))
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized or None


def _text_list(value: object) -> list[str]:
    if not isinstance(value, list):
        return []
    result: list[str] = []
    seen: set[str] = set()
    for item in value:
        normalized = _text(item)
        if normalized and normalized not in seen:
            seen.add(normalized)
            result.append(normalized)
    return result


def _pairs(value: object) -> list[dict[str, str]]:
    if not isinstance(value, list):
        return []
    result: list[dict[str, str]] = []
    for item in value:
        if not isinstance(item, dict):
            continue
        name = _text(item.get("name"))
        pair_value = _text(item.get("value"))
        if name and pair_value:
            result.append({"name": name, "value": pair_value})
    return sorted(result, key=lambda item: (item["name"], item["value"]))


def _semantic_hash(row: sa.RowMapping) -> str:
    try:
        promotion_texts = json.loads(row["promotion_texts"] or "[]")
    except (TypeError, json.JSONDecodeError):
        promotion_texts = []
    try:
        parameters = json.loads(row["parameters"] or "[]")
    except (TypeError, json.JSONDecodeError):
        parameters = []
    try:
        visible_comments = json.loads(row["visible_comments"] or "[]")
    except (TypeError, json.JSONDecodeError):
        visible_comments = []
    try:
        selected_options = json.loads(row["selected_options"] or "[]")
    except (TypeError, json.JSONDecodeError):
        selected_options = []
    document = {
        "identity": {
            "platform": _text(row["platform"]),
            "product_id": _text(row["external_product_id"]),
        },
        "contract": {
            "schema_version": _text(row["schema_version"]),
            "selector_contract_version": _text(row["selector_contract_version"]),
        },
        "comparison_context": {
            "contract_version": _text(row["comparison_context_contract_version"]),
            "status": _text(row["context_status"]) or "UNKNOWN",
            "selected_options": _pairs(selected_options),
        },
        "business": {
            "title": _text(row["title"]),
            "store": _text(row["store"]),
            "current_price_display": _text(row["current_price_text"]),
            "original_price_display": _text(row["original_price_text"]),
            "sales_display": _text(row["sales_text"]),
            "stock_display": _text(row["inventory_text"]),
            "promotion_texts": _text_list(promotion_texts),
            "parameters": _pairs(parameters),
            "reviews": {
                "state": _text(row["review_state"]),
                "visible_count": len(visible_comments) if isinstance(visible_comments, list) else 0,
            },
        },
    }
    encoded = json.dumps(document, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def upgrade() -> None:
    op.add_column("product_snapshots", sa.Column("last_received_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("product_snapshots", sa.Column("semantic_sha256", sa.String(length=64), nullable=True))
    op.create_index(op.f("ix_product_snapshots_last_received_at"), "product_snapshots", ["last_received_at"], unique=False)
    op.create_index(op.f("ix_product_snapshots_semantic_sha256"), "product_snapshots", ["semantic_sha256"], unique=False)

    connection = op.get_bind()
    rows = connection.execute(
        sa.text(
            """
            SELECT s.id, s.schema_version, s.selector_contract_version,
                   s.title, s.store, s.current_price_text, s.original_price_text,
                   s.sales_text, s.inventory_text, s.promotion_texts, s.parameters,
                   s.review_state, s.visible_comments, s.comparison_context_contract_version,
                   s.context_status, s.selected_options, s.server_received_at,
                   p.platform, p.external_product_id
            FROM product_snapshots AS s
            JOIN products AS p ON p.id = s.product_id
            """
        )
    ).mappings().all()
    for row in rows:
        connection.execute(
            sa.text(
                """
                UPDATE product_snapshots
                SET last_received_at = :last_received_at,
                    semantic_sha256 = :semantic_sha256
                WHERE id = :id
                """
            ),
            {
                "id": row["id"],
                "last_received_at": row["server_received_at"],
                "semantic_sha256": _semantic_hash(row),
            },
        )


def downgrade() -> None:
    op.drop_index(op.f("ix_product_snapshots_semantic_sha256"), table_name="product_snapshots")
    op.drop_index(op.f("ix_product_snapshots_last_received_at"), table_name="product_snapshots")
    op.drop_column("product_snapshots", "semantic_sha256")
    op.drop_column("product_snapshots", "last_received_at")
