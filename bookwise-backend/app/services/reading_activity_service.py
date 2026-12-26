from __future__ import annotations

from collections.abc import Sequence
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.reading_activity import BookCompletion, ReadingDay, ReadingGoal
from app.models.reading_progress import ReadingProgress

CALENDAR_DAYS = 7 * 18  # the activity calendar on the profile page
_ONE_DAY = timedelta(days=1)


def streaks(days: Sequence[date], today: date) -> tuple[int, int]:
    """(current, longest) runs of consecutive days, given distinct days in ascending order.

    The current streak still stands if the reader hasn't read yet today but did yesterday.
    """
    longest = run = 0
    previous: date | None = None
    for day in days:
        run = run + 1 if previous is not None and day - previous == _ONE_DAY else 1
        longest = max(longest, run)
        previous = day
    alive = previous is not None and previous >= today - _ONE_DAY
    return (run if alive else 0), longest


class ReadingActivityService:
    def __init__(self, db: Session):
        self.db = db

    def record(self, user_id: UUID, day: date, pages: int, finished_book_id: UUID | None = None) -> None:
        self._add_pages(user_id, day, pages)
        if finished_book_id is not None and self._has_finished(user_id, finished_book_id):
            self._insert_once(BookCompletion(user_id=user_id, book_id=finished_book_id, year=day.year))

    def stats(self, user_id: UUID, today: date) -> dict:
        rows = self.db.execute(
            select(ReadingDay.day, ReadingDay.pages)
            .where(ReadingDay.user_id == user_id, ReadingDay.day <= today)
            .order_by(ReadingDay.day)
        ).all()
        current, longest = streaks([row.day for row in rows], today)
        since = today - timedelta(days=CALENDAR_DAYS)
        return {
            "current_streak": current,
            "longest_streak": longest,
            "read_today": bool(rows) and rows[-1].day == today,
            "days": [{"day": row.day, "pages": row.pages} for row in rows if row.day > since],
            "goal": self.goal(user_id, today.year),
        }

    def goal(self, user_id: UUID, year: int) -> dict:
        target = self.db.execute(
            select(ReadingGoal.target).where(ReadingGoal.user_id == user_id, ReadingGoal.year == year)
        ).scalar_one_or_none()
        finished = self.db.execute(
            select(func.count(BookCompletion.id)).where(BookCompletion.user_id == user_id, BookCompletion.year == year)
        ).scalar_one()
        return {"year": year, "target": target, "finished": finished}

    def set_goal(self, user_id: UUID, year: int, target: int | None) -> dict:
        goal = self._find_goal(user_id, year)
        if target is None:
            if goal is not None:
                self.db.delete(goal)
                self.db.commit()
        elif goal is not None or not self._insert_once(ReadingGoal(user_id=user_id, year=year, target=target)):
            goal = goal or self._find_goal(user_id, year)
            goal.target = target
            self.db.commit()
        return self.goal(user_id, year)

    def _find_goal(self, user_id: UUID, year: int) -> ReadingGoal | None:
        return self.db.execute(
            select(ReadingGoal).where(ReadingGoal.user_id == user_id, ReadingGoal.year == year)
        ).scalar_one_or_none()

    def _add_pages(self, user_id: UUID, day: date, pages: int) -> None:
        add = (
            update(ReadingDay)
            .where(ReadingDay.user_id == user_id, ReadingDay.day == day)
            .values(pages=ReadingDay.pages + pages)
        )
        if self.db.execute(add).rowcount:
            self.db.commit()
        elif not self._insert_once(ReadingDay(user_id=user_id, day=day, pages=pages)):
            # Another tab created today's row in between: add to it instead.
            self.db.execute(add)
            self.db.commit()

    def _has_finished(self, user_id: UUID, book_id: UUID) -> bool:
        return self.db.execute(
            select(ReadingProgress.id).where(
                ReadingProgress.user_id == user_id,
                ReadingProgress.book_id == book_id,
                ReadingProgress.progress_percent == 100,
            )
        ).first() is not None

    def _insert_once(self, row) -> bool:
        """Insert a row, or return False if its unique key already exists."""
        self.db.add(row)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            return False
        return True
