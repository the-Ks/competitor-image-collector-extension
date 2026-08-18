"""Allow manual tasks to exist before the first product capture.

Revision ID: 20260818_0009
Revises: 20260818_0008
Create Date: 2026-08-18
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260818_0009"
down_revision: str | None = "20260818_0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "collection_tasks",
        sa.Column("target_external_product_id", sa.String(length=80), nullable=True),
    )
    op.create_index(
        op.f("ix_collection_tasks_target_external_product_id"),
        "collection_tasks",
        ["target_external_product_id"],
        unique=False,
    )
    op.execute(
        sa.text(
            """
            UPDATE collection_tasks
            SET target_external_product_id = (
                SELECT products.external_product_id
                FROM products
                WHERE products.id = collection_tasks.product_id
            )
            WHERE target_external_product_id IS NULL
            """
        )
    )
    with op.batch_alter_table("collection_tasks", recreate="always") as batch:
        batch.alter_column(
            "product_id",
            existing_type=sa.Integer(),
            nullable=True,
        )


def downgrade() -> None:
    with op.batch_alter_table("collection_tasks", recreate="always") as batch:
        batch.alter_column(
            "product_id",
            existing_type=sa.Integer(),
            nullable=False,
        )
    op.drop_index(op.f("ix_collection_tasks_target_external_product_id"), table_name="collection_tasks")
    op.drop_column("collection_tasks", "target_external_product_id")
