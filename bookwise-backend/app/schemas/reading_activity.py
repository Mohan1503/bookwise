from __future__ import annotations

from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field


class ReadingActivityCreate(BaseModel):
    """Pages just read. `day` is today's date where the reader is."""

    day: date
    pages: int = Field(default=1, ge=1, le=200)
    book_id: UUID | None = Field(default=None, description="Set when these pages finished the book")


class ReadingDayResponse(BaseModel):
    day: date
    pages: int


class ReadingGoalUpdate(BaseModel):
    year: int = Field(..., ge=2000, le=2200)
    target: int | None = Field(..., ge=1, le=365, description="Books to finish; null removes the goal")


class ReadingGoalResponse(BaseModel):
    year: int
    target: int | None = None
    finished: int = 0


class ReadingStatsResponse(BaseModel):
    current_streak: int
    longest_streak: int
    read_today: bool
    days: list[ReadingDayResponse]
    goal: ReadingGoalResponse
