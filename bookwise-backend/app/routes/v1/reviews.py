"""Readers' own ratings and reviews. Only these are ever shown as a book's rating."""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, inspect, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies.auth import get_current_user, get_optional_user, get_superadmin_user
from app.models.book import Book
from app.models.review import Review
from app.models.user import User
from app.schemas.reviews import AdminReview, BookRating, BookReviews, ReviewResponse, ReviewVisibility, ReviewWrite

_table_found = False


def reviews_open(db: Session = Depends(get_db)) -> None:
    """Answer 404 until the reviews migration has run, so the site works before it too."""
    global _table_found
    if not _table_found:
        _table_found = inspect(db.connection()).has_table(Review.__tablename__)
    if not _table_found:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reader reviews are not open yet.")


router = APIRouter(prefix="/reviews", tags=["Reviews"], dependencies=[Depends(reviews_open)])
admin_router = APIRouter(
    prefix="/admin/reviews", tags=["Admin"], dependencies=[Depends(get_superadmin_user), Depends(reviews_open)]
)

SHOWN = 50  # newest written reviews on a book's page


def _public_book(db: Session, book_id: UUID) -> Book:
    book = db.get(Book, book_id)
    if book is None or book.status != "PUBLISHED" or book.visibility != "PUBLIC":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    return book


def _response(review: Review, full_name: str) -> dict:
    # Everyone can read reviews, so only the reader's first name is shown.
    return {
        "id": review.id, "reader": (full_name.split() or ["Reader"])[0], "rating": review.rating,
        "body": review.body, "is_hidden": review.is_hidden, "created_at": review.created_at,
    }


def _summary(average, count: int) -> dict:
    return {"average": round(float(average), 1) if count else None, "count": count}


def _find(db: Session, user: User, book_id: UUID) -> Review | None:
    return db.execute(select(Review).where(Review.user_id == user.id, Review.book_id == book_id)).scalar_one_or_none()


@router.get("/summary", response_model=list[BookRating])
def rating_summaries(db: Session = Depends(get_db)):
    """The average rating of every book that has one."""
    rows = db.execute(
        select(Review.book_id, func.avg(Review.rating), func.count(Review.id))
        .where(Review.is_hidden.is_(False))
        .group_by(Review.book_id)
    )
    return [{"book_id": book_id, **_summary(average, count)} for book_id, average, count in rows]


@router.get("/books/{book_id}", response_model=BookReviews)
def book_reviews(book_id: UUID, reader: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    _public_book(db, book_id)
    shown = (Review.book_id == book_id, Review.is_hidden.is_(False))
    average, count = db.execute(select(func.avg(Review.rating), func.count(Review.id)).where(*shown)).one()
    rows = db.execute(
        select(Review, User.full_name)
        .join(User, User.id == Review.user_id)
        .where(*shown, Review.body.is_not(None))
        .order_by(Review.created_at.desc())
        .limit(SHOWN)
    ).all()
    mine = _find(db, reader, book_id) if reader else None
    return {
        **_summary(average, count),
        "reviews": [_response(review, name) for review, name in rows],
        "mine": _response(mine, reader.full_name) if mine else None,
    }


@router.put("/books/{book_id}", response_model=ReviewResponse)
def save_review(
    book_id: UUID,
    payload: ReviewWrite,
    reader: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Write or change the reader's one review. Changing a hidden review doesn't show it again."""
    _public_book(db, book_id)
    reader_id = reader.id
    for _ in range(2):
        review = _find(db, reader, book_id)
        if review is None:
            review = Review(user_id=reader_id, book_id=book_id)
            db.add(review)
        review.rating, review.body = payload.rating, payload.body
        try:
            db.commit()
        except IntegrityError:
            db.rollback()  # saved by another request at the same moment: update that one
            continue
        db.refresh(review)
        return _response(review, reader.full_name)
    raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Your review could not be saved. Please try again.")


@router.delete("/books/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(book_id: UUID, reader: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(delete(Review).where(Review.user_id == reader.id, Review.book_id == book_id))
    db.commit()


@admin_router.get("", response_model=list[AdminReview])
def list_reviews(db: Session = Depends(get_db)):
    """The newest reviews of every book, hidden ones included."""
    rows = db.execute(
        select(Review, User.full_name, Book.title)
        .join(User, User.id == Review.user_id)
        .join(Book, Book.id == Review.book_id)
        .order_by(Review.created_at.desc())
        .limit(200)
    ).all()
    return [{**_response(review, name), "book_id": review.book_id, "book_title": title} for review, name, title in rows]


@admin_router.patch("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def set_review_visibility(review_id: UUID, payload: ReviewVisibility, db: Session = Depends(get_db)):
    review = db.get(Review, review_id)
    if review is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    review.is_hidden = payload.is_hidden
    db.commit()
