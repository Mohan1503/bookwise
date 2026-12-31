from __future__ import annotations

from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, StringConstraints, model_validator

RequestStatus = Literal["NEW", "PLANNED", "DONE", "DECLINED"]
Rights = Literal["OWN", "PERMISSION", "PUBLIC_DOMAIN"]
Line = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
OptionalLine = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)] | None, AfterValidator(lambda v: v or None)
]
OptionalNote = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] | None, AfterValidator(lambda v: v or None)
]


class RequestWrite(BaseModel):
    kind: Literal["BOOK", "SUGGESTION"]
    title: OptionalLine = None
    author: OptionalLine = None
    message: OptionalNote = None

    @model_validator(mode="after")
    def has_content(self):
        if self.kind == "BOOK" and not self.title:
            raise ValueError("Enter the title of the book.")
        if self.kind == "SUGGESTION" and not self.message:
            raise ValueError("Write your suggestion.")
        return self


class RequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    kind: str
    title: str | None
    author: str | None
    message: str | None
    status: str
    reply: str | None
    created_at: datetime


class RequestAnswer(BaseModel):
    status: RequestStatus
    reply: OptionalNote = None


class Decision(BaseModel):
    reply: OptionalNote = None


class ContributionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    author_name: str
    credit_name: str
    status: str
    reply: str | None
    book_id: UUID | None
    is_live: bool = False
    created_at: datetime


class SentBy(BaseModel):
    reader_name: str
    reader_email: str


class AdminRequest(RequestResponse, SentBy):
    pass


class AdminContribution(ContributionResponse, SentBy):
    description: str
    language: str
    category: str | None
    rights: str
    rights_note: str | None
    pdf_name: str | None
    pdf_size: int | None


class BookCredit(BaseModel):
    contributor: str | None


class BookCreated(BaseModel):
    book_id: UUID


class Waiting(BaseModel):
    requests: int
    contributions: int
