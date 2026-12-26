from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies.auth import get_superadmin_user
from app.models.user import User
from app.routes.v1.admin.books import require_uploads_enabled
from app.schemas.reading_backgrounds import ReadingBackgroundResponse, ReadingBackgroundUpdate
from app.services.file_service import image_media_type
from app.services.reading_background_service import ReadingBackgroundService, background_response
from app.storage.file_storage import StorageError, StorageNotFoundError
from app.storage.filebase_storage import FilebaseStorageError

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(get_superadmin_user)],
)


def _get_or_404(service: ReadingBackgroundService, background_id: UUID):
    background = service.get(background_id)
    if background is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading background not found")
    return background


def _clean_form_text(value: str, field: str, max_length: int) -> str:
    cleaned = " ".join(value.split())
    if not cleaned:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"{field} must not be empty")
    if len(cleaned) > max_length:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{field} must be at most {max_length} characters",
        )
    return cleaned


@router.get("/reading-backgrounds", response_model=list[ReadingBackgroundResponse])
def list_admin_reading_backgrounds(db: Session = Depends(get_db)):
    """Every background, including drafts and inactive ones."""
    return [background_response(item, admin=True) for item in ReadingBackgroundService(db).list_all()]


@router.post("/reading-backgrounds", response_model=ReadingBackgroundResponse, status_code=status.HTTP_201_CREATED)
def create_reading_background(
    file: UploadFile = File(...),
    name: str = Form(...),
    description: str | None = Form(default=None),
    category: str = Form(default="General"),
    display_order: int = Form(default=0),
    admin: User = Depends(get_superadmin_user),
    db: Session = Depends(get_db),
):
    """Upload a background image with its details. It stays a draft until published."""
    require_uploads_enabled()
    name = _clean_form_text(name, "Name", 120)
    category = _clean_form_text(category, "Category", 60) if category.strip() else "General"
    description = " ".join(description.split()) if description else None
    if description and len(description) > 500:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Description must be at most 500 characters")
    if display_order < 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Display order must be zero or more")
    service = ReadingBackgroundService(db)
    try:
        background = service.create(
            admin=admin,
            upload=file,
            name=name,
            description=description,
            category=category,
            display_order=display_order,
        )
    except FilebaseStorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Cloud storage could not save the image; nothing was created.",
        ) from exc
    except StorageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return background_response(background, admin=True)


@router.put("/reading-backgrounds/{background_id}", response_model=ReadingBackgroundResponse)
def update_reading_background(
    background_id: UUID,
    payload: ReadingBackgroundUpdate,
    db: Session = Depends(get_db),
):
    """Edit details, active state or display order (publishing has its own endpoints)."""
    service = ReadingBackgroundService(db)
    background = _get_or_404(service, background_id)
    return background_response(service.update(background, payload.model_dump(exclude_unset=True)), admin=True)


@router.post("/reading-backgrounds/{background_id}/image", response_model=ReadingBackgroundResponse)
def replace_reading_background_image(
    background_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    require_uploads_enabled()
    service = ReadingBackgroundService(db)
    background = _get_or_404(service, background_id)
    try:
        background = service.replace_image(background, file)
    except FilebaseStorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Cloud storage could not save the image; the old image was kept.",
        ) from exc
    except StorageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return background_response(background, admin=True)


@router.get("/reading-backgrounds/{background_id}/image")
def get_admin_reading_background_image(background_id: UUID, db: Session = Depends(get_db)):
    """Preview an image whatever its publish state (the admin portal sends the token)."""
    service = ReadingBackgroundService(db)
    background = _get_or_404(service, background_id)
    try:
        content = service.storage.read_background_image(background.image_path)
    except StorageNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading background image not found") from exc
    except StorageError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Storage could not provide the image.") from exc
    return Response(content=content, media_type=image_media_type(background.image_path), headers={"Cache-Control": "no-store"})


@router.post("/reading-backgrounds/{background_id}/publish", response_model=ReadingBackgroundResponse)
def publish_reading_background(background_id: UUID, db: Session = Depends(get_db)):
    service = ReadingBackgroundService(db)
    return background_response(service.set_published(_get_or_404(service, background_id), True), admin=True)


@router.post("/reading-backgrounds/{background_id}/unpublish", response_model=ReadingBackgroundResponse)
def unpublish_reading_background(background_id: UUID, db: Session = Depends(get_db)):
    service = ReadingBackgroundService(db)
    return background_response(service.set_published(_get_or_404(service, background_id), False), admin=True)


@router.delete("/reading-backgrounds/{background_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reading_background(background_id: UUID, db: Session = Depends(get_db)):
    service = ReadingBackgroundService(db)
    service.delete(_get_or_404(service, background_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
