from __future__ import annotations

from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.authors import AuthorResponse
from app.schemas.books import BookResponse
from app.schemas.categories import CategoryResponse
from app.schemas.publishers import PublisherResponse


class AdminAuthorResponse(AuthorResponse):
    book_count: int = 0


class AdminCategoryResponse(CategoryResponse):
    book_count: int = 0


class AdminPublisherResponse(PublisherResponse):
    book_count: int = 0


class AdminStatsResponse(BaseModel):
    books: int
    published_books: int
    draft_books: int
    archived_books: int
    authors: int
    categories: int
    publishers: int
    users: int
    recent_books: list[BookResponse] = Field(default_factory=list)


class BookCount(BaseModel):
    book_id: UUID
    title: str
    count: int


class DayCount(BaseModel):
    day: date
    count: int


class AdminAnalyticsResponse(BaseModel):
    active_readers: int  # last 30 days, like the AI figures
    books_started: int
    books_finished: int
    ai_questions: int
    ai_readers: int
    ai_by_day: list[DayCount]
    most_read: list[BookCount]
    most_asked: list[BookCount]
    most_wished: list[BookCount]


class AdminSettingsResponse(BaseModel):
    environment: str
    storage_provider: str
    uploads_enabled: bool
    max_upload_size_mb: int
    allowed_cover_extensions: list[str]
    allowed_book_extensions: list[str]
    allowed_background_extensions: list[str]
    max_background_size_mb: int
    access_token_expire_minutes: int
