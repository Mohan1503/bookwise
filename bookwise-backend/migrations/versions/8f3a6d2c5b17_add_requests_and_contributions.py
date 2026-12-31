"""Add readers' requests, suggestions and contributed books.

Revision ID: 8f3a6d2c5b17
Revises: 5e1c9b4d7a26
Create Date: 2026-12-31
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "8f3a6d2c5b17"
down_revision = "5e1c9b4d7a26"
branch_labels = None
depends_on = None

ID = postgresql.UUID(as_uuid=True)


def _times():
    return (
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def upgrade() -> None:
    op.create_table(
        "library_requests",
        sa.Column("id", ID, primary_key=True),
        sa.Column("user_id", ID, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("title", sa.String(255), nullable=True),
        sa.Column("author", sa.String(255), nullable=True),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("status", sa.String(20), server_default="NEW", nullable=False),
        sa.Column("reply", sa.Text(), nullable=True),
        *_times(),
        sa.CheckConstraint("kind IN ('BOOK', 'SUGGESTION')", name="ck_library_requests_kind"),
        sa.CheckConstraint("status IN ('NEW', 'PLANNED', 'DONE', 'DECLINED')", name="ck_library_requests_status"),
    )
    op.create_index("ix_library_requests_user_id", "library_requests", ["user_id"])
    op.create_table(
        "contributions",
        sa.Column("id", ID, primary_key=True),
        sa.Column("user_id", ID, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("book_id", ID, sa.ForeignKey("books.id", ondelete="SET NULL"), nullable=True),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("author_name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("language", sa.String(50), server_default="en", nullable=False),
        sa.Column("category_id", ID, sa.ForeignKey("categories.id", ondelete="SET NULL"), nullable=True),
        sa.Column("rights", sa.String(20), nullable=False),
        sa.Column("rights_note", sa.Text(), nullable=True),
        sa.Column("credit_name", sa.String(100), nullable=False),
        sa.Column("status", sa.String(20), server_default="WAITING", nullable=False),
        sa.Column("reply", sa.Text(), nullable=True),
        sa.Column("storage_provider", sa.String(20), nullable=True),
        sa.Column("pdf_path", sa.String(1000), nullable=True),
        sa.Column("pdf_name", sa.String(255), nullable=True),
        sa.Column("pdf_size", sa.BigInteger(), nullable=True),
        sa.Column("pdf_checksum", sa.String(64), nullable=True),
        sa.Column("cover_path", sa.String(1000), nullable=True),
        *_times(),
        sa.CheckConstraint("status IN ('WAITING', 'ACCEPTED', 'DECLINED')", name="ck_contributions_status"),
        sa.CheckConstraint("rights IN ('OWN', 'PERMISSION', 'PUBLIC_DOMAIN')", name="ck_contributions_rights"),
    )
    op.create_index("ix_contributions_user_id", "contributions", ["user_id"])
    op.create_index("ix_contributions_book_id", "contributions", ["book_id"])


def downgrade() -> None:
    op.drop_table("contributions")
    op.drop_table("library_requests")
