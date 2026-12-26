"""Reading backgrounds: the published catalogue, the images, and each reader's choice."""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.reading_backgrounds import (
    ReaderBackgroundPreferenceResponse,
    ReaderBackgroundPreferenceUpdate,
    ReadingBackgroundResponse,
)
from app.services.file_service import image_media_type
from app.services.reading_background_service import (
    ReadingBackgroundService,
    background_response,
    selectable_background,
)
from app.storage.file_storage import StorageError, StorageNotFoundError
from app.storage.filebase_storage import FilebaseStorageError

router = APIRouter(prefix="/reading-backgrounds", tags=["Reading Backgrounds"])
reader_router = APIRouter(prefix="/reader", tags=["Reader"])


def _preference_response(preference) -> ReaderBackgroundPreferenceResponse:
    background = selectable_background(preference)
    if background is None:
        return ReaderBackgroundPreferenceResponse()
    return ReaderBackgroundPreferenceResponse(
        background_id=background.id,
        background=background_response(background),
    )


@router.get("", response_model=list[ReadingBackgroundResponse])
def list_reading_backgrounds(db: Session = Depends(get_db)):
    """Backgrounds readers may choose from (published and active only), in display order."""
    return [background_response(item) for item in ReadingBackgroundService(db).list_published()]


@router.get("/{background_id}/image")
def reading_background_image(background_id: UUID, db: Session = Depends(get_db)):
    service = ReadingBackgroundService(db)
    background = service.get(background_id)
    if background is None or not background.is_active or not background.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading background not found")
    try:
        content = service.storage.read_background_image(background.image_path)
    except StorageNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading background not found") from exc
    except FilebaseStorageError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Cloud storage could not provide the reading background.") from exc
    except StorageError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Storage could not provide the reading background.") from exc
    return Response(
        content=content,
        media_type=image_media_type(background.image_path),
        # The URL carries a version, so a replaced image is fetched fresh.
        headers={"Cache-Control": "public, max-age=86400"},
    )


@reader_router.get("/background", response_model=ReaderBackgroundPreferenceResponse)
def get_background_preference(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The signed-in reader's saved background, or the default when it is no longer available."""
    return _preference_response(ReadingBackgroundService(db).preference(user))


@reader_router.put("/background", response_model=ReaderBackgroundPreferenceResponse)
def save_background_preference(
    payload: ReaderBackgroundPreferenceUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Choose a reading background, or send null to return to the default."""
    service = ReadingBackgroundService(db)
    if payload.background_id is not None:
        background = service.get(payload.background_id)
        if background is None or not background.is_active or not background.is_published:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading background not found")
    return _preference_response(service.save_preference(user, payload.background_id))
