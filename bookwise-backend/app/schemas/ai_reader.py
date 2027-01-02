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
    """Help with selected `text`, or summarise or make a quiz from some pages.

    With `text`, the pages say where it is, so the AI can read what surrounds it. A
    `followup` asks a `question` about the text; `history` starts with the help given.

    Leave `book_id` out for text from a reader's own PDF, which never reaches the server:
    the app then sends the words `around` the selection itself.
    """

    book_id: UUID | None = None
    task: Literal["simplify", "explain", "translate", "followup", "summary", "quiz"]
    language: Literal["en", "te"] = "en"
    text: str | None = Field(default=None, max_length=2000)
    around: str | None = Field(default=None, max_length=3000)
    question: str | None = Field(default=None, max_length=500)
    history: list[ChatTurn] = Field(default_factory=list, max_length=20)
    page_from: int | None = Field(default=None, ge=1)
    page_to: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def check_task_input(self) -> "StudyRequest":
        if self.task in ("simplify", "explain", "translate", "followup"):
            self.text = (self.text or "").strip()
            if not self.text:
                raise ValueError("Select some text first")
        else:
            self.text = None
            if self.book_id is None:
                raise ValueError("Choose a book first")
        self.question = (self.question or "").strip() if self.task == "followup" else None
        if self.question == "":
            raise ValueError("Type a question first")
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
