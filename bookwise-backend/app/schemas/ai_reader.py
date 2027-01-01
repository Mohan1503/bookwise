from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=8000)


class AskRequest(BaseModel):
    book_id: UUID
    question: str = Field(min_length=1, max_length=2000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=20)
    language: Literal["en", "te"] = "en"

    @field_validator("question")
    @classmethod
    def strip_question(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Question must not be empty")
        return value


class StudyRequest(BaseModel):
    """Explain or translate selected `text`, or summarise or make a quiz from some pages."""

    book_id: UUID
    task: Literal["explain", "translate", "summary", "quiz"]
    language: Literal["en", "te"] = "en"
    text: str | None = Field(default=None, max_length=2000)
    page_from: int | None = Field(default=None, ge=1)
    page_to: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def check_task_input(self) -> "StudyRequest":
        if self.task in ("explain", "translate"):
            self.text = (self.text or "").strip()
            if not self.text:
                raise ValueError("Select some text first")
        else:
            self.text = None
        if self.page_from and self.page_to and self.page_from > self.page_to:
            raise ValueError("page_from must not be after page_to")
        return self


class AiIndexStatus(BaseModel):
    """Where one book stands in the AI Reader, for the admin portal."""

    # no_pdf | pending | queued | indexing | indexed | empty | failed
    state: str
    page_count: int = 0
    chunk_count: int = 0
    indexed_at: datetime | None = None
    error: str | None = None
    auto_index: bool


class AiBookStatus(BaseModel):
    """A published book the AI Reader can answer about, from its indexed text."""

    model_config = ConfigDict(from_attributes=True)

    book_id: UUID
    mode: Literal["text"]
    page_count: int = 0
    chunk_count: int = 0
    indexed_at: datetime | None = None
