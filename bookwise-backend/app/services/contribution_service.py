"""Moves a contributed book from a reader's upload to a draft in the library."""
from __future__ import annotations

import logging
import re
import unicodedata
import uuid

from sqlalchemy import func, inspect, select
from sqlalchemy.orm import Session

from app.models.author import Author
from app.models.book import Book
from app.models.book_file import BookFile
from app.models.category import Category
from app.models.community import Contribution
from app.models.user import User
from app.services.file_service import FileService
from app.storage.file_storage import StorageError

logger = logging.getLogger(__name__)

RIGHTS_STATUS = {
    "OWN": "Shared by its author",
    "PERMISSION": "Shared with permission",
    "PUBLIC_DOMAIN": "Public domain",  # also lets visitors without an account open it
}
_FILE_FIELDS = ("storage_provider", "pdf_path", "pdf_name", "pdf_size", "pdf_checksum", "cover_path")
_tables_found = False


def tables_exist(db: Session) -> bool:
    """False until the migration has run, so the rest of the site works before it too."""
    global _tables_found
    if not _tables_found:
        _tables_found = inspect(db.connection()).has_table(Contribution.__tablename__)
    return _tables_found


def _free_slug(db: Session, model, text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    base = re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:200] or f"{model.__name__.lower()}-{uuid.uuid4().hex[:8]}"
    slug, number = base, 2
    while db.execute(select(model.id).where(model.slug == slug)).first():
        slug, number = f"{base}-{number}", number + 1
    return slug


def _author(db: Session, name: str) -> Author:
    found = db.execute(select(Author).where(func.lower(Author.name) == name.lower()).limit(1)).scalar_one_or_none()
    return found or Author(name=name, slug=_free_slug(db, Author, name))


def clear_files(contribution: Contribution) -> None:
    for field in _FILE_FIELDS:
        setattr(contribution, field, None)


def create_draft(db: Session, contribution: Contribution, admin: User) -> Book:
    """Add the book as a private draft that uses the files already uploaded. Doesn't commit."""
    category = db.get(Category, contribution.category_id) if contribution.category_id else None
    book = Book(
        id=contribution.id,
        title=contribution.title,
        slug=_free_slug(db, Book, contribution.title),
        description=contribution.description,
        language=contribution.language,
        rights_status=RIGHTS_STATUS[contribution.rights],
        cover_image_path=contribution.cover_path,
        status="DRAFT",
        visibility="PRIVATE",
        uploaded_by=admin.id,
        authors=[_author(db, contribution.author_name)],
        categories=[category] if category else [],
        book_files=[
            BookFile(
                format="pdf",
                original_filename=contribution.pdf_name,
                stored_filename=contribution.pdf_path.rsplit("/", 1)[-1],
                storage_path=contribution.pdf_path,
                storage_provider=contribution.storage_provider,
                file_size=contribution.pdf_size,
                mime_type="application/pdf",
                checksum=contribution.pdf_checksum,
                is_active=True,
            )
        ],
    )
    db.add(book)
    db.flush()
    contribution.book_id = book.id
    contribution.status = "ACCEPTED"
    clear_files(contribution)
    return book


def delete_files(db: Session, contribution: Contribution) -> None:
    """Remove a waiting contribution's files. The PDF goes first: if that fails, nothing changed."""
    files = FileService(db)
    if contribution.pdf_path:
        files.delete_stored_pdf(contribution.storage_provider, contribution.pdf_path)
    files.delete_cover(contribution.cover_path)


def delete_waiting_files(db: Session, user: User) -> None:
    """Before an account is deleted: its rows go with it, but stored files would be left behind."""
    if not tables_exist(db):
        return
    waiting = select(Contribution).where(Contribution.user_id == user.id, Contribution.status == "WAITING")
    for contribution in db.execute(waiting).scalars():
        try:
            delete_files(db, contribution)
        except StorageError:
            logger.warning("Could not remove a contributed file during account deletion")
