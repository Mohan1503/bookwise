from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class ReviewWrite(BaseModel):
    rating: int = Field(ge=1, le=5)
    body: str | None = Field(default=None, max_length=2000)

    @field_validator("body")
    @classmethod
    def blank_is_none(cls, value: str | None) -> str | None:
        return (value or "").strip() or None


class ReviewResponse(BaseModel):
    id: UUID
    reader: str
    rating: int
    body: str | None
    is_hidden: bool
    created_at: datetime


class RatingSummary(BaseModel):
    average: float | None
    count: int


class BookReviews(RatingSummary):
    reviews: list[ReviewResponse]
    mine: ReviewResponse | None


class BookRating(RatingSummary):
    book_id: UUID


class AdminReview(ReviewResponse):
    book_id: UUID
    book_title: str


class ReviewVisibility(BaseModel):
    is_hidden: bool
