from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies.auth import get_superadmin_user
from app.models.ai_question import AiQuestion
from app.models.book import Book
from app.models.reading_progress import ReadingProgress
from app.models.wishlist import Wishlist
from app.schemas.admin import AdminAnalyticsResponse, BookCount, DayCount

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(get_superadmin_user)])

CHART_DAYS = 14
TOP = 5


def _top_books(db: Session, model, *conditions) -> list[BookCount]:
    """The books with the most rows in `model`."""
    count = func.count(model.id)
    rows = db.execute(
        select(Book.id, Book.title, count)
        .join(model, model.book_id == Book.id)
        .where(*conditions)
        .group_by(Book.id, Book.title)
        .order_by(count.desc(), Book.title)
        .limit(TOP)
    ).all()
    return [BookCount(book_id=book_id, title=title, count=total) for book_id, title, total in rows]


@router.get("/analytics", response_model=AdminAnalyticsResponse)
def admin_analytics(db: Session = Depends(get_db)):
    """How readers use the library. Totals only: no reader is named and no question text is stored."""
    now = datetime.now(timezone.utc)
    month = now - timedelta(days=30)
    first_day = now.date() - timedelta(days=CHART_DAYS - 1)
    since = datetime.combine(first_day, datetime.min.time(), tzinfo=timezone.utc)

    def scalar(statement) -> int:
        return int(db.execute(statement).scalar_one())

    # Counted here rather than grouped in SQL, so days are UTC on every database.
    per_day: dict = {}
    for asked_at in db.execute(select(AiQuestion.created_at).where(AiQuestion.created_at >= since)).scalars():
        day = (asked_at if asked_at.tzinfo is None else asked_at.astimezone(timezone.utc)).date()
        per_day[day] = per_day.get(day, 0) + 1
    days = [first_day + timedelta(days=offset) for offset in range(CHART_DAYS)]

    return AdminAnalyticsResponse(
        active_readers=scalar(
            select(func.count(func.distinct(ReadingProgress.user_id))).where(ReadingProgress.updated_at >= month)
        ),
        books_started=scalar(select(func.count()).select_from(ReadingProgress)),
        books_finished=scalar(
            select(func.count()).select_from(ReadingProgress).where(ReadingProgress.progress_percent >= 100)
        ),
        ai_questions=scalar(select(func.count()).select_from(AiQuestion).where(AiQuestion.created_at >= month)),
        ai_readers=scalar(
            select(func.count(func.distinct(AiQuestion.user_id))).where(AiQuestion.created_at >= month)
        ),
        ai_by_day=[DayCount(day=day, count=per_day.get(day, 0)) for day in days],
        most_read=_top_books(db, ReadingProgress),
        most_asked=_top_books(db, AiQuestion, AiQuestion.created_at >= month),
        most_wished=_top_books(db, Wishlist),
    )
