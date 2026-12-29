"""Add famous public-domain novels and self-motivation books from Project Gutenberg, ready to read.

Run from the backend directory (uses DATABASE_URL and storage settings from .env):

    python -m app.scripts.add_novels            # add any that are missing
    python -m app.scripts.add_novels --only dracula --skip-index
    python -m app.scripts.add_novels --rebuild  # also replace the PDFs

The books are listed in app/novels/catalogue.py and app/novels/motivation.py. Each is downloaded once (kept in
storage/gutenberg), split into chapters, typeset as a reading PDF with a chapter list,
stored like an admin upload and indexed for the AI Reader. Safe to run more than once.
"""
from __future__ import annotations

import argparse
import sys
import tempfile
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

from sqlalchemy import select

from app.database.session import SessionLocal
from app.models.author import Author
from app.models.book import Book
from app.models.category import Category
from app.models.role import Role, UserRole
from app.models.user import User
from app.novels.catalogue import NOVELS, Novel
from app.novels.chapters import split_headings
from app.novels.motivation import MOTIVATION
from app.novels.text import split_chapters
from app.rag.indexer import index_book
from app.scripts.add_story_books import CATEGORIES as STORY_CATEGORIES, _get_or_create, fetch_text
from app.scripts.attach_book_file import attach_pdf
from app.stories.pdf import build_story_pdf
from app.stories.text import Story, decode

LIBRARY = NOVELS + MOTIVATION

CATEGORIES = {
    **STORY_CATEGORIES,
    "adventure": ("Adventure", "Journeys, quests and narrow escapes."),
    "biography": ("Biography", "The lives of remarkable people."),
    "finance": ("Finance", "Money, saving and building wealth."),
    "horror": ("Horror", "Dark, chilling stories best read with the lights on."),
    "mystery": ("Mystery", "Clues, secrets and detectives."),
    "personal-development": ("Personal Development", "Better habits, clear goals and a stronger mind."),
    "philosophy": ("Philosophy", "Big questions about how to live."),
    "psychology": ("Psychology", "How people think, feel and behave."),
    "romance": ("Romance", "Love stories, happy and otherwise."),
    "science-fiction": ("Science Fiction", "Other worlds, strange futures and big ideas."),
    "thriller": ("Thriller", "Suspense that keeps the pages turning."),
}


def chapters_of(novel: Novel, raw: bytes) -> list[Story]:
    if novel.headings:
        chapters = split_headings(decode(raw), novel.headings, **novel.split)
    else:
        chapters = split_chapters(decode(raw), novel.chapter, **novel.split)
    if len(chapters) != novel.chapters:
        raise ValueError(f"{novel.title}: expected {novel.chapters} chapters, found {len(chapters)}")
    return chapters


def add_novel(db, novel: Novel, *, rebuild: bool, index: bool) -> str:
    book = db.execute(select(Book).where(Book.slug == novel.slug)).scalar_one_or_none()
    created = book is None
    has_pdf = not created and any(item.is_active and item.format.lower() == "pdf" for item in book.book_files)
    summary = f"{novel.title}: already added; use --rebuild to replace the PDF."
    if not has_pdf or rebuild:
        # Build the PDF first, so a problem with the text never leaves a book without one.
        chapters = chapters_of(novel, fetch_text(novel.gutenberg_id))
        pdf_bytes, _ = build_story_pdf(novel.title, novel.author[1], chapters, credit=novel.credit)
        if created:
            superadmin_id = db.execute(
                select(User.id).join(UserRole, UserRole.user_id == User.id).join(Role, Role.id == UserRole.role_id)
                .where(Role.name == "superadmin").limit(1)
            ).scalar_one_or_none()
            slug, name = novel.author
            book = Book(
                title=novel.title,
                slug=novel.slug,
                description=novel.description,
                isbn=novel.isbn,
                language="en",
                publication_date=datetime(novel.year, 1, 1, tzinfo=timezone.utc),
                price=Decimal("0"),
                rating=novel.rating,
                featured=False,
                status="PUBLISHED",
                visibility="PUBLIC",
                rights_status="Public domain",
                uploaded_by=superadmin_id,
                authors=[_get_or_create(db, Author, slug, name=name)],
                categories=[
                    _get_or_create(db, Category, item, name=CATEGORIES[item][0], description=CATEGORIES[item][1])
                    for item in novel.categories
                ],
            )
            db.add(book)
            db.commit()
        with tempfile.TemporaryDirectory() as folder:
            pdf_path = Path(folder) / f"{novel.slug}.pdf"
            pdf_path.write_bytes(pdf_bytes)
            attached = attach_pdf(db, novel.slug, pdf_path, replace=True)
        summary = f"{'Added' if created else 'Updated'} {novel.title}: {len(chapters)} chapters. {attached}"
    if index:
        db.refresh(book)
        result = index_book(db, book, force=rebuild)
        summary += f" AI index: {result.status if result else 'no PDF'}."
    return summary


def main() -> int:
    parser = argparse.ArgumentParser(description="Add public-domain novels.")
    parser.add_argument("--only", action="append", help="slug of one book to add (repeatable)")
    parser.add_argument("--rebuild", action="store_true", help="replace existing PDFs")
    parser.add_argument("--skip-index", action="store_true", help="do not index the books for the AI Reader")
    args = parser.parse_args()

    novels = [novel for novel in LIBRARY if not args.only or novel.slug in args.only]
    if not novels:
        parser.error("no matching books; see app/novels for the slugs")
    with SessionLocal() as db:
        for novel in novels:
            print(add_novel(db, novel, rebuild=args.rebuild, index=not args.skip_index), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
