"""Add reading backgrounds and per-reader reading preferences.

Revision ID: 7b2e5c9d1a34
Revises: a8c4e2f6b9d1
Create Date: 2026-12-23
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "7b2e5c9d1a34"
down_revision = "a8c4e2f6b9d1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "reading_backgrounds",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("description", sa.String(500), nullable=True),
        sa.Column("image_path", sa.String(500), nullable=False),
        sa.Column("category", sa.String(60), nullable=False, server_default="General"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(
        "ix_reading_backgrounds_published_order",
        "reading_backgrounds",
        ["is_published", "is_active", "display_order"],
    )

    op.create_table(
        "user_reading_preferences",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column(
            "background_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("reading_backgrounds.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("user_reading_preferences")
    op.drop_index("ix_reading_backgrounds_published_order", table_name="reading_backgrounds")
    op.drop_table("reading_backgrounds")
