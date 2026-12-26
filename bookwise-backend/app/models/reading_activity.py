"""What a reader did on each day, the books they finished, and their yearly goal."""
from __future__ import annotations

import uuid
from datetime import date

from sqlalchemy import Date, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class ReadingDay(Base):
    """One row per reader per day they read (the day is in the reader's own time zone)."""

    __tablename__ = "reading_days"
    __table_args__ = (UniqueConstraint("user_id", "day", name="uq_reading_days_user_day"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    day: Mapped[date] = mapped_column(Date, nullable=False)
    pages: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class BookCompletion(Base):
    """A book finished in a year; finishing it again that year doesn't count twice."""

    __tablename__ = "book_completions"
    __table_args__ = (UniqueConstraint("user_id", "book_id", "year", name="uq_book_completions_user_book_year"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    book_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("books.id", ondelete="CASCADE"), nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)


class ReadingGoal(Base):
    """How many books a reader wants to finish in a year."""

    __tablename__ = "reading_goals"
    __table_args__ = (UniqueConstraint("user_id", "year", name="uq_reading_goals_user_year"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    target: Mapped[int] = mapped_column(Integer, nullable=False)
