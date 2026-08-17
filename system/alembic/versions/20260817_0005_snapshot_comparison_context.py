"""Add snapshot comparison context.

Revision ID: 20260817_0005
Revises: 20260817_0004
Create Date: 2026-08-17
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260817_0005"
down_revision: str | None = "20260817_0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "product_snapshots",
        sa.Column(
            "comparison_context_contract_version",
            sa.String(length=80),
            nullable=False,
            server_default="taobao-snapshot-context.v1",
        ),
    )
    op.add_column(
        "product_snapshots",
        sa.Column("context_status", sa.String(length=16), nullable=False, server_default="UNKNOWN"),
    )
    op.add_column(
        "product_snapshots",
        sa.Column("selected_options", sa.Text(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "product_snapshots",
        sa.Column("context_signature", sa.String(length=64), nullable=True),
    )
    op.create_index(op.f("ix_product_snapshots_context_status"), "product_snapshots", ["context_status"], unique=False)
    op.create_index(op.f("ix_product_snapshots_context_signature"), "product_snapshots", ["context_signature"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_product_snapshots_context_signature"), table_name="product_snapshots")
    op.drop_index(op.f("ix_product_snapshots_context_status"), table_name="product_snapshots")
    op.drop_column("product_snapshots", "context_signature")
    op.drop_column("product_snapshots", "selected_options")
    op.drop_column("product_snapshots", "context_status")
    op.drop_column("product_snapshots", "comparison_context_contract_version")
