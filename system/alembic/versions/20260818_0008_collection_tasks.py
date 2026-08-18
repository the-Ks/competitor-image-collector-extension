"""Add local collection task queue and lease contract.

Revision ID: 20260818_0008
Revises: 20260817_0007
Create Date: 2026-08-18
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260818_0008"
down_revision: str | None = "20260817_0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "collection_tasks",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("task_type", sa.String(length=64), nullable=False),
        sa.Column("platform", sa.String(length=24), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("monitoring_target_id", sa.Integer(), nullable=True),
        sa.Column("target_url", sa.Text(), nullable=False),
        sa.Column("collection_scope", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("scheduled_for", sa.DateTime(timezone=True), nullable=False),
        sa.Column("available_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("lease_token", sa.String(length=128), nullable=True),
        sa.Column("lease_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("attempt_count", sa.Integer(), nullable=False),
        sa.Column("max_attempts", sa.Integer(), nullable=False),
        sa.Column("dedupe_key", sa.String(length=64), nullable=False),
        sa.Column("last_error_code", sa.String(length=80), nullable=True),
        sa.Column("last_error_message", sa.String(length=480), nullable=True),
        sa.Column("result_snapshot_id", sa.Integer(), nullable=True),
        sa.Column("result_summary", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["monitoring_target_id"], ["product_monitoring_targets.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["result_snapshot_id"], ["product_snapshots.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("dedupe_key", name="uq_collection_tasks_dedupe_key"),
    )
    op.create_index(op.f("ix_collection_tasks_available_at"), "collection_tasks", ["available_at"], unique=False)
    op.create_index(op.f("ix_collection_tasks_created_at"), "collection_tasks", ["created_at"], unique=False)
    op.create_index(op.f("ix_collection_tasks_dedupe_key"), "collection_tasks", ["dedupe_key"], unique=False)
    op.create_index(op.f("ix_collection_tasks_lease_expires_at"), "collection_tasks", ["lease_expires_at"], unique=False)
    op.create_index(op.f("ix_collection_tasks_monitoring_target_id"), "collection_tasks", ["monitoring_target_id"], unique=False)
    op.create_index(op.f("ix_collection_tasks_platform"), "collection_tasks", ["platform"], unique=False)
    op.create_index(op.f("ix_collection_tasks_product_id"), "collection_tasks", ["product_id"], unique=False)
    op.create_index(op.f("ix_collection_tasks_result_snapshot_id"), "collection_tasks", ["result_snapshot_id"], unique=False)
    op.create_index(op.f("ix_collection_tasks_scheduled_for"), "collection_tasks", ["scheduled_for"], unique=False)
    op.create_index(op.f("ix_collection_tasks_status"), "collection_tasks", ["status"], unique=False)
    op.create_index(op.f("ix_collection_tasks_task_type"), "collection_tasks", ["task_type"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_collection_tasks_task_type"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_status"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_scheduled_for"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_result_snapshot_id"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_product_id"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_platform"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_monitoring_target_id"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_lease_expires_at"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_dedupe_key"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_created_at"), table_name="collection_tasks")
    op.drop_index(op.f("ix_collection_tasks_available_at"), table_name="collection_tasks")
    op.drop_table("collection_tasks")
