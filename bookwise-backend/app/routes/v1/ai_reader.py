from __future__ import annotations

import logging
import math

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import and_, select
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.dependencies.auth import get_current_user, is_superadmin
from app.models.book import Book
from app.models.book_chunk import BookIndex
from app.models.user import User
from app.rag import answer, retrieval, rewrite, study
from app.rag.rate_limit import record_question
from app.schemas.ai_reader import AiBookStatus, AskRequest, StudyRequest
from app.services.book_service import BookService

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ai", tags=["AI Reader"])

_STREAM_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}


@router.get("/books", response_model=list[AiBookStatus])
def list_ai_books(db: Session = Depends(get_db)):
    """Every published book the AI Reader can answer about: those with indexed text."""
    rows = db.execute(
        select(Book.id, BookIndex)
        .join(BookIndex, and_(BookIndex.book_id == Book.id, BookIndex.status == "indexed"))
        .where(Book.status == "PUBLISHED", Book.visibility == "PUBLIC")
    ).all()
    return [
        AiBookStatus(
            book_id=book_id,
            mode="text",
            page_count=index.page_count,
            chunk_count=index.chunk_count,
            indexed_at=index.indexed_at,
        )
        for book_id, index in rows
    ]


@router.post(
    "/ask",
    response_class=StreamingResponse,
    responses={200: {"content": {"text/event-stream": {}}, "description": "Server-sent events"}},
)
def ask_about_book(
    payload: AskRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Answer a question about a book, streamed as server-sent events.

    Events (JSON in each `data:` line): `sources` (the numbered passages used), `text` (answer deltas), `citations` (source numbers backing
    the preceding text), then `done` or `error`.
    """
    book = _open_book(db, user, payload.book_id)
    book_id = book.id
    title = book.title
    authors = ", ".join(author.name for author in book.authors)
    history = [turn.model_dump() for turn in payload.history]
    if not _has_text(db, book_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The AI Reader can only answer about books with full text, and this book doesn't have it.",
        )

    _count_question(db, user, book_id)

    # Whole-book questions already sample the whole book; others get search phrases.
    extra_queries = (
        []
        if retrieval.is_overview_question(payload.question)
        else rewrite.rewrite_question(title=title, authors=authors, question=payload.question, history=history)
    )
    # All database work happens here; the stream itself only talks to the AI service.
    passages = _retrieve(db, book_id, payload.question, extra_queries)
    limit = answer.passage_limit()
    if limit is not None:
        passages = answer.fit_passages(passages, limit)
    events = answer.stream_answer(
        book_id=str(book_id),
        title=title,
        authors=authors,
        question=payload.question,
        history=history,
        passages=passages,
        language=payload.language,
    )
    return StreamingResponse(events, media_type="text/event-stream", headers=_STREAM_HEADERS)


@router.post(
    "/study",
    response_class=StreamingResponse,
    responses={200: {"content": {"text/event-stream": {}}, "description": "Server-sent events"}},
)
def study_book(
    payload: StudyRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Simplify, explain, translate or discuss selected text, or summarise or quiz on some pages.

    Streams the same events as /ai/ask, without citations. Counts towards the same limits.
    """
    book_id = title = None
    authors = ""
    passages, around = [], payload.around or ""
    if payload.book_id is None:  # text from the reader's own PDF
        _require_ai()
    else:
        book = _open_book(db, user, payload.book_id)
        book_id, title = book.id, book.title
        authors = ", ".join(author.name for author in book.authors)
    if payload.text is not None:
        if book_id is not None and payload.page_from:
            around = study.text_around(db, book_id, payload.page_from, payload.page_to or payload.page_from)
        if payload.task == "translate":
            around = ""
    else:
        if not _has_text(db, book_id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Summaries and quizzes need the book's text, which isn't available for this book.",
            )
        passages = study.passages_between(db, book_id, payload.page_from, payload.page_to)
        if not passages:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="There isn't any readable text on those pages.",
            )
    _count_question(db, user, book_id)
    events = study.stream_study(
        task=payload.task, language=payload.language, title=title, authors=authors,
        text=payload.text, passages=passages, around=around,
        question=payload.question, history=[turn.model_dump() for turn in payload.history],
    )
    return StreamingResponse(events, media_type="text/event-stream", headers=_STREAM_HEADERS)


def _open_book(db: Session, user: User, book_id) -> Book:
    book = BookService(db).get_book_by_id(book_id)
    is_public = book is not None and book.status == "PUBLISHED" and book.visibility == "PUBLIC"
    # Superadmins can preview the answer for drafts and private books from the admin editor.
    if book is None or (not is_public and not is_superadmin(db, user)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    _require_ai()
    return book


def _require_ai() -> None:
    if not answer.is_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI Reader is not available yet: no AI service key is configured.",
        )


def _has_text(db: Session, book_id) -> bool:
    return db.execute(
        select(BookIndex.book_file_id).where(BookIndex.book_id == book_id, BookIndex.status == "indexed")
    ).first() is not None


def _in_words(seconds: int) -> str:
    minutes = math.ceil(seconds / 60)
    if minutes < 60:
        return "a minute" if minutes == 1 else f"{minutes} minutes"
    hours = math.ceil(minutes / 60)
    return "about an hour" if hours == 1 else f"about {hours} hours"


def _count_question(db: Session, user: User, book_id) -> None:
    """Record one AI request, or refuse it when the reader is over the hourly or daily limit."""
    retry_after = record_question(
        db, user.id, book_id, hourly=settings.AI_REQUESTS_PER_HOUR, daily=settings.AI_REQUESTS_PER_DAY
    )
    if retry_after is not None:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                "You've used your AI help for now. Everyone shares a small free allowance. "
                f"You can ask again in {_in_words(retry_after)}."
            ),
            headers={"Retry-After": str(retry_after)},
        )


def _retrieve(db: Session, book_id, question: str, extra_queries: list[str]):
    try:
        return retrieval.retrieve(db, book_id, question, extra_queries=extra_queries)
    except OperationalError:
        # Neon occasionally drops a connection (for example while waking from sleep).
        # The search only reads, so retry once on a fresh connection.
        logger.warning("AI Reader: database connection dropped during search; retrying once")
        db.rollback()
        return retrieval.retrieve(db, book_id, question, extra_queries=extra_queries)
