"""Readers ask for books, send suggestions and contribute books; admins answer them."""
from __future__ import annotations

import uuid
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import Response
from pydantic import StringConstraints
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import conflict_on_integrity_error
from app.database.session import get_db
from app.dependencies.auth import get_current_user, get_superadmin_user
from app.models.book import Book
from app.models.category import Category
from app.models.community import Contribution, LibraryRequest
from app.models.user import User
from app.rag.index_queue import index_queue
from app.schemas.community import (
    AdminContribution,
    AdminRequest,
    BookCreated,
    BookCredit,
    ContributionResponse,
    Decision,
    Line,
    RequestAnswer,
    RequestResponse,
    RequestWrite,
    Rights,
    Waiting,
)
from app.services import contribution_service
from app.services.file_service import FileService, image_media_type
from app.storage.file_storage import StorageError, StorageNotFoundError
from app.storage.filebase_storage import FilebaseStorageError

MAX_OPEN_REQUESTS = 10  # per reader, until an admin answers some
MAX_WAITING_BOOKS = 3
MAX_PDF_MB = 30
MAX_COVER_MB = 5
SHOWN = 500


def community_open(db: Session = Depends(get_db)) -> None:
    if not contribution_service.tables_exist(db):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Requests and contributions are not open yet.")


router = APIRouter(tags=["Community"], dependencies=[Depends(community_open)])
admin_router = APIRouter(
    prefix="/admin", tags=["Admin"], dependencies=[Depends(get_superadmin_user), Depends(community_open)]
)


def _storage_failed(exc: StorageError) -> HTTPException:
    if isinstance(exc, StorageNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="That file was not found.")
    if isinstance(exc, FilebaseStorageError):
        return HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY, detail="File storage did not answer, so nothing was changed. Please try again."
        )
    return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


def _count(db: Session, model, *where) -> int:
    return db.execute(select(func.count(model.id)).where(*where)).scalar_one()


def _live_books(db: Session, contributions: list[Contribution]) -> set[UUID]:
    ids = [item.book_id for item in contributions if item.book_id]
    if not ids:
        return set()
    return set(db.execute(
        select(Book.id).where(Book.id.in_(ids), Book.status == "PUBLISHED", Book.visibility == "PUBLIC")
    ).scalars())


# Requests and suggestions ------------------------------------------------------


@router.get("/requests", response_model=list[RequestResponse])
def my_requests(reader: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.execute(
        select(LibraryRequest).where(LibraryRequest.user_id == reader.id)
        .order_by(LibraryRequest.created_at.desc()).limit(100)
    ).scalars().all()


@router.post("/requests", response_model=RequestResponse, status_code=status.HTTP_201_CREATED)
def send_request(payload: RequestWrite, reader: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if _count(db, LibraryRequest, LibraryRequest.user_id == reader.id, LibraryRequest.status == "NEW") >= MAX_OPEN_REQUESTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"You already have {MAX_OPEN_REQUESTS} waiting for an answer. Delete one below or wait for a reply.",
        )
    item = LibraryRequest(user_id=reader.id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/requests/{request_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_request(request_id: UUID, reader: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.get(LibraryRequest, request_id)
    if item is None or item.user_id != reader.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    db.delete(item)
    db.commit()


@admin_router.get("/requests", response_model=list[AdminRequest])
def list_requests(db: Session = Depends(get_db)):
    rows = db.execute(
        select(LibraryRequest, User).join(User, User.id == LibraryRequest.user_id)
        .order_by(LibraryRequest.created_at.desc()).limit(SHOWN)
    )
    return [
        {**RequestResponse.model_validate(item).model_dump(), "reader_name": user.full_name, "reader_email": user.email}
        for item, user in rows
    ]


@admin_router.patch("/requests/{request_id}", status_code=status.HTTP_204_NO_CONTENT)
def answer_request(request_id: UUID, payload: RequestAnswer, db: Session = Depends(get_db)):
    item = db.get(LibraryRequest, request_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    item.status, item.reply = payload.status, payload.reply
    db.commit()


@admin_router.get("/waiting", response_model=Waiting)
def waiting_counts(db: Session = Depends(get_db)):
    """How many things need an admin's answer, for the badge in the menu."""
    return {
        "requests": _count(db, LibraryRequest, LibraryRequest.status == "NEW"),
        "contributions": _count(db, Contribution, Contribution.status == "WAITING"),
    }


# Contributed books -------------------------------------------------------------


@router.get("/contributions/books/{book_id}", response_model=BookCredit)
def book_credit(book_id: UUID, db: Session = Depends(get_db)):
    """The name to thank on a book's page, or null."""
    name = db.execute(
        select(Contribution.credit_name).join(Book, Book.id == Contribution.book_id)
        .where(Book.id == book_id, Book.status == "PUBLISHED", Book.visibility == "PUBLIC").limit(1)
    ).scalar_one_or_none()
    return {"contributor": name}


@router.get("/contributions", response_model=list[ContributionResponse])
def my_contributions(reader: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.execute(
        select(Contribution).where(Contribution.user_id == reader.id).order_by(Contribution.created_at.desc()).limit(100)
    ).scalars().all()
    live = _live_books(db, items)
    return [
        ContributionResponse.model_validate(item).model_copy(update={"is_live": item.book_id in live}) for item in items
    ]


@router.post("/contributions", response_model=ContributionResponse, status_code=status.HTTP_201_CREATED)
def contribute(
    title: Annotated[Line, Form()],
    author_name: Annotated[Line, Form()],
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=20, max_length=4000), Form()],
    credit_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100), Form()],
    rights: Annotated[Rights, Form()],
    pdf: Annotated[UploadFile, File()],
    cover: Annotated[UploadFile, File()],
    language: Annotated[str, StringConstraints(pattern=r"^[a-z]{2,3}$"), Form()] = "en",
    category_id: Annotated[UUID | None, Form()] = None,
    rights_note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000), Form()] = "",
    reader: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if rights != "OWN" and not rights_note:
        raise HTTPException(
            status_code=422, detail="Say who gave you permission, or why the book is out of copyright."
        )
    if category_id and db.get(Category, category_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="That category was not found.")
    if _count(db, Contribution, Contribution.user_id == reader.id, Contribution.status == "WAITING") >= MAX_WAITING_BOOKS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"You already have {MAX_WAITING_BOOKS} books waiting for a decision. Please wait for those first.",
        )
    for upload, limit, name in ((pdf, MAX_PDF_MB, "PDF"), (cover, MAX_COVER_MB, "cover image")):
        if (upload.size or 0) > limit * 1024 * 1024:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"The {name} can be up to {limit} MB.")

    files = FileService(db)
    contribution = Contribution(
        id=uuid.uuid4(), user_id=reader.id, title=title, author_name=author_name, description=description,
        credit_name=credit_name, rights=rights, rights_note=rights_note or None, language=language, category_id=category_id,
    )
    try:
        # The cover is checked first because it is smaller: a bad one costs no PDF upload.
        contribution.cover_path = files.save_cover(cover, contribution.id)
        saved = files.store_book_file(contribution.id, pdf, pdf_only=True)
        contribution.storage_provider = saved["provider"]
        contribution.pdf_path = saved["relative_path"]
        contribution.pdf_name = saved["original_filename"][-255:]
        contribution.pdf_size = saved["file_size"]
        contribution.pdf_checksum = saved["checksum"]
        db.add(contribution)
        db.commit()
    except Exception as exc:
        db.rollback()
        try:
            contribution_service.delete_files(db, contribution)
        except StorageError:
            pass  # nothing refers to the leftover file
        if isinstance(exc, StorageError):
            raise _storage_failed(exc) from exc
        raise
    db.refresh(contribution)
    return contribution


@router.delete("/contributions/{contribution_id}", status_code=status.HTTP_204_NO_CONTENT)
def withdraw(contribution_id: UUID, reader: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Take back a book that has not been accepted, with its files."""
    item = db.get(Contribution, contribution_id, with_for_update=True)
    if item is None or item.user_id != reader.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contribution not found")
    if item.status == "ACCEPTED":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This book has already been accepted.")
    try:
        contribution_service.delete_files(db, item)
    except StorageError as exc:
        raise _storage_failed(exc) from exc
    db.delete(item)
    db.commit()


def _get(db: Session, contribution_id: UUID) -> Contribution:
    item = db.get(Contribution, contribution_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contribution not found")
    return item


def _get_waiting(db: Session, contribution_id: UUID) -> Contribution:
    # Locked, so two clicks cannot both decide.
    item = db.get(Contribution, contribution_id, with_for_update=True)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contribution not found")
    if item.status != "WAITING":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This book has already been decided.")
    return item


@admin_router.get("/contributions", response_model=list[AdminContribution])
def list_contributions(db: Session = Depends(get_db)):
    rows = db.execute(
        select(Contribution, User, Category.name)
        .join(User, User.id == Contribution.user_id)
        .outerjoin(Category, Category.id == Contribution.category_id)
        .order_by(Contribution.created_at.desc()).limit(SHOWN)
    ).all()
    live = _live_books(db, [item for item, _, _ in rows])
    fields = [name for name in AdminContribution.model_fields if name in Contribution.__table__.columns]
    return [
        {
            **{name: getattr(item, name) for name in fields}, "is_live": item.book_id in live, "category": category,
            "reader_name": user.full_name, "reader_email": user.email,
        }
        for item, user, category in rows
    ]


@admin_router.get("/contributions/{contribution_id}/{kind}")
def contribution_file(contribution_id: UUID, kind: str, db: Session = Depends(get_db)):
    """The waiting book's `pdf` or `cover`, for the admin to look at."""
    item = _get(db, contribution_id)
    path = {"pdf": item.pdf_path, "cover": item.cover_path}.get(kind)
    if not path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="That file was not found.")
    files = FileService(db)
    try:
        content = files.read_stored_pdf(item.storage_provider, path) if kind == "pdf" else files.read_cover(path)
    except StorageError as exc:
        raise _storage_failed(exc) from exc
    media_type = "application/pdf" if kind == "pdf" else image_media_type(path)
    return Response(content=content, media_type=media_type, headers={"Cache-Control": "no-store"})


@admin_router.post("/contributions/{contribution_id}/accept", response_model=BookCreated)
def accept_contribution(
    contribution_id: UUID,
    payload: Decision,
    admin: User = Depends(get_superadmin_user),
    db: Session = Depends(get_db),
):
    """Turn it into a draft book. The admin checks and publishes it in the book editor."""
    item = _get_waiting(db, contribution_id)
    with conflict_on_integrity_error(db, "Another book or author was added at the same moment. Please try again."):
        item.reply = payload.reply
        book_id = contribution_service.create_draft(db, item, admin).id
        db.commit()
    if settings.AI_AUTO_INDEX_UPLOADS:
        index_queue.enqueue(book_id)
    return {"book_id": book_id}


@admin_router.post("/contributions/{contribution_id}/decline", status_code=status.HTTP_204_NO_CONTENT)
def decline_contribution(contribution_id: UUID, payload: Decision, db: Session = Depends(get_db)):
    """Say no and delete the files. The reader still sees the answer."""
    item = _get_waiting(db, contribution_id)
    try:
        contribution_service.delete_files(db, item)
    except StorageError as exc:
        raise _storage_failed(exc) from exc
    contribution_service.clear_files(item)
    item.status, item.reply = "DECLINED", payload.reply
    db.commit()
