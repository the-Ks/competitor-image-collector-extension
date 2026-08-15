"""Add Taobao product snapshot storage.

Revision ID: 20260814_0002
Revises: 20260813_0001
Create Date: 2026-08-14
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260814_0002"
down_revision: str | None = "20260813_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "products",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("platform", sa.String(length=24), nullable=False),
        sa.Column("external_product_id", sa.String(length=80), nullable=False),
        sa.Column("canonical_url", sa.String(length=512), nullable=False),
        sa.Column("first_seen_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("platform", "external_product_id", name="uq_products_platform_external_id"),
    )
    op.create_index(op.f("ix_products_last_seen_at"), "products", ["last_seen_at"], unique=False)
    op.create_index(op.f("ix_products_platform"), "products", ["platform"], unique=False)

    op.create_table(
        "product_snapshots",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("schema_version", sa.String(length=80), nullable=False),
        sa.Column("selector_contract_version", sa.String(length=80), nullable=False),
        sa.Column("source_captured_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("server_received_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("payload_sha256", sa.String(length=64), nullable=False),
        sa.Column("canonical_payload", sa.Text(), nullable=False),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("store", sa.String(length=120), nullable=True),
        sa.Column("current_price_text", sa.String(length=120), nullable=False),
        sa.Column("original_price_text", sa.String(length=120), nullable=True),
        sa.Column("sales_text", sa.String(length=120), nullable=True),
        sa.Column("inventory_text", sa.String(length=120), nullable=True),
        sa.Column("promotion_texts", sa.Text(), nullable=False),
        sa.Column("parameters", sa.Text(), nullable=False),
        sa.Column("review_state", sa.String(length=40), nullable=False),
        sa.Column("review_summary_text", sa.String(length=120), nullable=True),
        sa.Column("visible_comments", sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("product_id", "payload_sha256", name="uq_product_snapshots_product_payload_hash"),
    )
    op.create_index(op.f("ix_product_snapshots_payload_sha256"), "product_snapshots", ["payload_sha256"], unique=False)
    op.create_index(op.f("ix_product_snapshots_product_id"), "product_snapshots", ["product_id"], unique=False)
    op.create_index(op.f("ix_product_snapshots_server_received_at"), "product_snapshots", ["server_received_at"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_product_snapshots_server_received_at"), table_name="product_snapshots")
    op.drop_index(op.f("ix_product_snapshots_product_id"), table_name="product_snapshots")
    op.drop_index(op.f("ix_product_snapshots_payload_sha256"), table_name="product_snapshots")
    op.drop_table("product_snapshots")
    op.drop_index(op.f("ix_products_platform"), table_name="products")
    op.drop_index(op.f("ix_products_last_seen_at"), table_name="products")
    op.drop_table("products")
