"""Store the latest successful full Taobao source URL.

Revision ID: 20260817_0007
Revises: 20260817_0006
Create Date: 2026-08-17
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "20260817_0007"
down_revision: str | None = "20260817_0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "products",
        sa.Column("last_successful_page_url", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("products", "last_successful_page_url")
