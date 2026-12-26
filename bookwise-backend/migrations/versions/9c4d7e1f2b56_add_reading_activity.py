"""Add reading days, finished books per year and yearly reading goals.

Revision ID: 9c4d7e1f2b56
Revises: 7b2e5c9d1a34
Create Date: 2026-12-26
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "9c4d7e1f2b56"
down_revision = "7b2e5c9d1a34"
branch_labels = None
depends_on = None


def _id() -> sa.Column:
    return sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True)


def _owner(name: str, target: str) -> sa.Column:
    return sa.Column(name, postgresql.UUID(as_uuid=True), sa.ForeignKey(target, ondelete="CASCADE"), nullable=False)


def upgrade() -> None:
    op.create_table(
        "reading_days",
        _id(),
        _owner("user_id", "users.id"),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("pages", sa.Integer(), nullable=False),
        sa.UniqueConstraint("user_id", "day", name="uq_reading_days_user_day"),
    )
    op.create_table(
        "book_completions",
        _id(),
        _owner("user_id", "users.id"),
        _owner("book_id", "books.id"),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.UniqueConstraint("user_id", "book_id", "year", name="uq_book_completions_user_book_year"),
    )
    op.create_table(
        "reading_goals",
        _id(),
        _owner("user_id", "users.id"),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("target", sa.Integer(), nullable=False),
        sa.UniqueConstraint("user_id", "year", name="uq_reading_goals_user_year"),
    )
    # Books already finished count towards the year they were last read.
    op.execute(
        """
        INSERT INTO book_completions (id, user_id, book_id, year)
        SELECT gen_random_uuid(), user_id, book_id, EXTRACT(YEAR FROM MAX(updated_at))::int
        FROM reading_progress
        WHERE progress_percent = 100
        GROUP BY user_id, book_id
        """
    )


def downgrade() -> None:
    op.drop_table("reading_goals")
    op.drop_table("book_completions")
    op.drop_table("reading_days")
