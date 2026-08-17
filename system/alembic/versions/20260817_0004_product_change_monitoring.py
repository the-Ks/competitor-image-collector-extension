"""Add product monitoring targets and change events.

Revision ID: 20260817_0004
Revises: 20260815_0003
Create Date: 2026-08-17
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260817_0004"
down_revision: str | None = "20260815_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "product_monitoring_targets",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        sa.Column("baseline_snapshot_id", sa.Integer(), nullable=True),
        sa.Column("last_compared_snapshot_id", sa.Integer(), nullable=True),
        sa.Column("image_baseline_max_id", sa.Integer(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("paused_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_error_code", sa.String(length=80), nullable=True),
        sa.ForeignKeyConstraint(["baseline_snapshot_id"], ["product_snapshots.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["last_compared_snapshot_id"], ["product_snapshots.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("product_id", name="uq_product_monitoring_targets_product_id"),
    )
    op.create_index(op.f("ix_product_monitoring_targets_baseline_snapshot_id"), "product_monitoring_targets", ["baseline_snapshot_id"], unique=False)
    op.create_index(op.f("ix_product_monitoring_targets_last_compared_snapshot_id"), "product_monitoring_targets", ["last_compared_snapshot_id"], unique=False)
    op.create_index(op.f("ix_product_monitoring_targets_product_id"), "product_monitoring_targets", ["product_id"], unique=False)
    op.create_index(op.f("ix_product_monitoring_targets_status"), "product_monitoring_targets", ["status"], unique=False)

    op.create_table(
        "product_change_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("source", sa.String(length=24), nullable=False),
        sa.Column("previous_snapshot_id", sa.Integer(), nullable=True),
        sa.Column("current_snapshot_id", sa.Integer(), nullable=True),
        sa.Column("change_type", sa.String(length=40), nullable=False),
        sa.Column("field_path", sa.String(length=160), nullable=False),
        sa.Column("old_value", sa.Text(), nullable=True),
        sa.Column("new_value", sa.Text(), nullable=True),
        sa.Column("reliable_numeric_delta", sa.String(length=80), nullable=True),
        sa.Column("numeric_delta_kind", sa.String(length=80), nullable=True),
        sa.Column("detected_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("comparison_batch", sa.String(length=120), nullable=False),
        sa.Column("fingerprint", sa.String(length=64), nullable=False),
        sa.ForeignKeyConstraint(["current_snapshot_id"], ["product_snapshots.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["previous_snapshot_id"], ["product_snapshots.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("fingerprint", name="uq_product_change_events_fingerprint"),
    )
    op.create_index(op.f("ix_product_change_events_change_type"), "product_change_events", ["change_type"], unique=False)
    op.create_index(op.f("ix_product_change_events_comparison_batch"), "product_change_events", ["comparison_batch"], unique=False)
    op.create_index(op.f("ix_product_change_events_current_snapshot_id"), "product_change_events", ["current_snapshot_id"], unique=False)
    op.create_index(op.f("ix_product_change_events_detected_at"), "product_change_events", ["detected_at"], unique=False)
    op.create_index(op.f("ix_product_change_events_fingerprint"), "product_change_events", ["fingerprint"], unique=False)
    op.create_index(op.f("ix_product_change_events_previous_snapshot_id"), "product_change_events", ["previous_snapshot_id"], unique=False)
    op.create_index(op.f("ix_product_change_events_product_id"), "product_change_events", ["product_id"], unique=False)
    op.create_index(op.f("ix_product_change_events_source"), "product_change_events", ["source"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_product_change_events_source"), table_name="product_change_events")
    op.drop_index(op.f("ix_product_change_events_product_id"), table_name="product_change_events")
    op.drop_index(op.f("ix_product_change_events_previous_snapshot_id"), table_name="product_change_events")
    op.drop_index(op.f("ix_product_change_events_fingerprint"), table_name="product_change_events")
    op.drop_index(op.f("ix_product_change_events_detected_at"), table_name="product_change_events")
    op.drop_index(op.f("ix_product_change_events_current_snapshot_id"), table_name="product_change_events")
    op.drop_index(op.f("ix_product_change_events_comparison_batch"), table_name="product_change_events")
    op.drop_index(op.f("ix_product_change_events_change_type"), table_name="product_change_events")
    op.drop_table("product_change_events")

    op.drop_index(op.f("ix_product_monitoring_targets_status"), table_name="product_monitoring_targets")
    op.drop_index(op.f("ix_product_monitoring_targets_product_id"), table_name="product_monitoring_targets")
    op.drop_index(op.f("ix_product_monitoring_targets_last_compared_snapshot_id"), table_name="product_monitoring_targets")
    op.drop_index(op.f("ix_product_monitoring_targets_baseline_snapshot_id"), table_name="product_monitoring_targets")
    op.drop_table("product_monitoring_targets")
