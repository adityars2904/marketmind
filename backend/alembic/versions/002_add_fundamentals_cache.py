"""Add fundamentals_cache table.

Revision ID: 002
Revises: 001
Create Date: 2026-03-22
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers
revision = "002"
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "fundamentals_cache",
        sa.Column("id", sa.BigInteger, primary_key=True, autoincrement=True),
        sa.Column("symbol", sa.String(32), nullable=False),
        sa.Column("data", sa.JSON, nullable=False),
        sa.Column("source", sa.String(50), nullable=True),
        sa.Column(
            "fetched_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("NOW()"),
        ),
        sa.UniqueConstraint("symbol", name="uq_fundamentals_symbol"),
    )
    op.create_index(
        "ix_fundamentals_cache_symbol_fetched",
        "fundamentals_cache",
        ["symbol", sa.text("fetched_at DESC")],
    )


def downgrade() -> None:
    op.drop_index("ix_fundamentals_cache_symbol_fetched", table_name="fundamentals_cache")
    op.drop_table("fundamentals_cache")
