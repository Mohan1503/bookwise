"""Per-user limits on AI Reader questions, stored in the database (survives restarts)."""
from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.ai_question import AiQuestion

HOUR = timedelta(hours=1)
DAY = timedelta(days=1)


def record_question(db: Session, user_id: UUID, book_id: UUID | None, *, hourly: int, daily: int) -> int | None:
    """Record one question. Returns seconds to wait if the user is over a limit (0 = no limit).

    The day is the last 24 hours, so it means the same in every time zone. A refused
    question is not recorded, so waiting is enough to be allowed again.
    """
    now = datetime.now(timezone.utc)
    waits = [_wait(db, user_id, now, window, limit) for window, limit in ((HOUR, hourly), (DAY, daily)) if limit > 0]
    if any(waits):
        return max(waits)
    db.add(AiQuestion(user_id=user_id, book_id=book_id, created_at=now))
    db.commit()
    return None


def _wait(db: Session, user_id: UUID, now: datetime, window: timedelta, limit: int) -> int:
    """Seconds until fewer than `limit` questions lie within `window` (0 = already so)."""
    nth_latest = db.execute(
        select(AiQuestion.created_at)
        .where(AiQuestion.user_id == user_id, AiQuestion.created_at > now - window)
        .order_by(AiQuestion.created_at.desc())
        .offset(limit - 1)
        .limit(1)
    ).scalar_one_or_none()
    if nth_latest is None:
        return 0
    if nth_latest.tzinfo is None:  # SQLite, used by the tests
        nth_latest = nth_latest.replace(tzinfo=timezone.utc)
    return max(1, math.ceil((nth_latest + window - now).total_seconds()))
