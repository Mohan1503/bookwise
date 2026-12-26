from __future__ import annotations

import uuid
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.reading_background import ReadingBackground
from app.models.reading_preference import UserReadingPreference
from app.models.user import User
from app.schemas.reading_backgrounds import ReadingBackgroundResponse
from app.services.file_service import FileService


def background_image_url(background: ReadingBackground) -> str:
    """API path for the image; the frontend resolves it against the API base URL."""
    version = int(background.updated_at.timestamp()) if background.updated_at else 0
    return f"/reading-backgrounds/{background.id}/image?v={version}"


def admin_background_image_url(background: ReadingBackground) -> str:
    version = int(background.updated_at.timestamp()) if background.updated_at else 0
    return f"/admin/reading-backgrounds/{background.id}/image?v={version}"


def background_response(background: ReadingBackground, *, admin: bool = False) -> ReadingBackgroundResponse:
    return ReadingBackgroundResponse(
        id=background.id,
        name=background.name,
        description=background.description,
        category=background.category,
        image_url=(admin_background_image_url if admin else background_image_url)(background),
        is_active=background.is_active,
        is_published=background.is_published,
        display_order=background.display_order,
        created_at=background.created_at,
        updated_at=background.updated_at,
    )


def selectable_background(preference: UserReadingPreference | None) -> ReadingBackground | None:
    """The saved background, but only while readers are still allowed to see it."""
    background = preference.background if preference else None
    if background is None or not background.is_active or not background.is_published:
        return None
    return background


class ReadingBackgroundService:
    """Reading-background records and their stored images, plus reader preferences."""

    def __init__(self, db: Session, storage: FileService | None = None):
        self.db = db
        self.storage = storage or FileService(db)

    # --- Backgrounds ---------------------------------------------------------------
    def list_published(self) -> list[ReadingBackground]:
        statement = (
            select(ReadingBackground)
            .where(ReadingBackground.is_active.is_(True), ReadingBackground.is_published.is_(True))
            .order_by(ReadingBackground.display_order, ReadingBackground.name)
        )
        return list(self.db.execute(statement).scalars().all())

    def list_all(self) -> list[ReadingBackground]:
        statement = select(ReadingBackground).order_by(
            ReadingBackground.display_order, ReadingBackground.created_at
        )
        return list(self.db.execute(statement).scalars().all())

    def get(self, background_id: UUID) -> ReadingBackground | None:
        return self.db.get(ReadingBackground, background_id)

    def create(
        self,
        *,
        admin: User,
        upload: UploadFile,
        name: str,
        description: str | None,
        category: str,
        display_order: int,
    ) -> ReadingBackground:
        # Reserve the id first: the storage key uses it, and a rejected image never
        # leaves a half-created row in the session.
        background_id = uuid.uuid4()
        path, _ = self.storage.save_background_image(upload, background_id)
        background = ReadingBackground(
            id=background_id,
            name=name,
            description=description,
            category=category or "General",
            display_order=display_order,
            is_active=True,
            is_published=False,  # reviewed, then published
            created_by=admin.id,
            image_path=path,
        )
        self.db.add(background)
        try:
            self.db.commit()
        except Exception:
            self.db.rollback()
            self.storage.delete_background_image(path)
            raise
        self.db.refresh(background)
        return background

    def update(self, background: ReadingBackground, changes: dict) -> ReadingBackground:
        for field in ("name", "description", "category", "is_active", "display_order"):
            if field in changes:
                setattr(background, field, changes[field])
        self.db.commit()
        self.db.refresh(background)
        return background

    def replace_image(self, background: ReadingBackground, upload: UploadFile) -> ReadingBackground:
        previous = background.image_path
        path, _ = self.storage.save_background_image(upload, background.id)
        background.image_path = path
        try:
            self.db.commit()
        except Exception:
            self.db.rollback()
            self.storage.delete_background_image(path)
            raise
        self.db.refresh(background)
        self.storage.delete_background_image(previous)
        return background

    def set_published(self, background: ReadingBackground, published: bool) -> ReadingBackground:
        background.is_published = published
        self.db.commit()
        self.db.refresh(background)
        return background

    def delete(self, background: ReadingBackground) -> None:
        image_path = background.image_path
        self.db.delete(background)
        self.db.commit()
        self.storage.delete_background_image(image_path)

    # --- Reader preference ---------------------------------------------------------
    def preference(self, user: User) -> UserReadingPreference | None:
        statement = (
            select(UserReadingPreference)
            .options(joinedload(UserReadingPreference.background))
            .where(UserReadingPreference.user_id == user.id)
        )
        return self.db.execute(statement).scalar_one_or_none()

    def save_preference(self, user: User, background_id: UUID | None) -> UserReadingPreference:
        preference = self.db.execute(
            select(UserReadingPreference).where(UserReadingPreference.user_id == user.id)
        ).scalar_one_or_none()
        if preference is None:
            preference = UserReadingPreference(user_id=user.id)
            self.db.add(preference)
        preference.background_id = background_id
        self.db.commit()
        self.db.expire_all()
        saved = self.preference(user)
        assert saved is not None
        return saved
