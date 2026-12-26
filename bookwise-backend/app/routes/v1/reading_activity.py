"""Reading streak, activity calendar and yearly goal (shown on the profile page)."""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.reading_activity import (
    ReadingActivityCreate,
    ReadingGoalResponse,
    ReadingGoalUpdate,
    ReadingStatsResponse,
)
from app.services.reading_activity_service import ReadingActivityService

router = APIRouter(prefix="/reader", tags=["Reader"])


def _check_is_today(day: date) -> None:
    """Somewhere on Earth it is `day` now: at most one day either side of the UTC date."""
    if abs(day - datetime.now(timezone.utc).date()) > timedelta(days=1):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="The day must be today's date")


@router.post("/activity", status_code=status.HTTP_204_NO_CONTENT)
def record_reading(
    payload: ReadingActivityCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _check_is_today(payload.day)
    ReadingActivityService(db).record(user.id, payload.day, payload.pages, payload.book_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/stats", response_model=ReadingStatsResponse)
def reading_stats(
    today: date = Query(..., description="Today's date where the reader is"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _check_is_today(today)
    return ReadingActivityService(db).stats(user.id, today)


@router.put("/goal", response_model=ReadingGoalResponse)
def set_reading_goal(
    payload: ReadingGoalUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ReadingActivityService(db).set_goal(user.id, payload.year, payload.target)
