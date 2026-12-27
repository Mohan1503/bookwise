"""Allow one progress row, wishlist entry, author link and category link per pair.

Without this, two saves arriving together could both insert a row.

Revision ID: 2d6f8a3b7c90
Revises: 9c4d7e1f2b56
Create Date: 2026-12-27
"""

from alembic import op


revision = "2d6f8a3b7c90"
down_revision = "9c4d7e1f2b56"
branch_labels = None
depends_on = None

# (table, columns that must be unique together, column that says which duplicate is newest)
_RULES = [
    ("reading_progress", ("user_id", "book_id"), "updated_at"),
    ("wishlists", ("user_id", "book_id"), "created_at"),
    ("book_authors", ("book_id", "author_id"), "created_at"),
    ("book_categories", ("book_id", "category_id"), "created_at"),
]


def _name(table: str, columns: tuple[str, str]) -> str:
    return f"uq_{table}_{'_'.join(column.removesuffix('_id') for column in columns)}"


def upgrade() -> None:
    for table, columns, newest in _RULES:
        same = " AND ".join(f"old.{column} = newer.{column}" for column in columns)
        # Keep only the newest row of any duplicates.
        op.execute(
            f"DELETE FROM {table} old USING {table} newer "
            f"WHERE {same} AND (old.{newest}, old.id) < (newer.{newest}, newer.id)"
        )
        op.create_unique_constraint(_name(table, columns), table, list(columns))


def downgrade() -> None:
    for table, columns, _ in reversed(_RULES):
        op.drop_constraint(_name(table, columns), table, type_="unique")
