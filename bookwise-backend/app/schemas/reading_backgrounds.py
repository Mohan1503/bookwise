from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class ReadingBackgroundResponse(BaseModel):
    """A background as the API returns it. The image itself is served from image_url."""

    id: UUID
    name: str
    description: str | None = None
    category: str
    image_url: str
    is_active: bool = True
    is_published: bool = True
    display_order: int = 0
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ReadingBackgroundUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    category: str | None = Field(default=None, min_length=1, max_length=60)
    is_active: bool | None = None
    display_order: int | None = Field(default=None, ge=0, le=100_000)

    @field_validator("name", "category", "is_active", "display_order")
    @classmethod
    def reject_null(cls, value):
        # Leave a field out to keep it; only the description can be cleared.
        if value is None:
            raise ValueError("This field must not be null")
        return value

    @field_validator("name", "category")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise ValueError("This field must not be empty")
        return value

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = " ".join(value.split())
        return value or None


class ReaderBackgroundPreferenceResponse(BaseModel):
    """The reader's saved choice; both fields are null when using the default."""

    background_id: UUID | None = None
    background: ReadingBackgroundResponse | None = None


class ReaderBackgroundPreferenceUpdate(BaseModel):
    background_id: UUID | None = None
