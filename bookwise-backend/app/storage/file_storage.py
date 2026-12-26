from __future__ import annotations

import hashlib
import logging
import os
from pathlib import Path
from typing import Any

from fastapi import UploadFile

from app.core.config import settings

logger = logging.getLogger(__name__)


class StorageError(RuntimeError):
    pass


class StorageNotFoundError(StorageError):
    pass


class LocalFileStorage:
    def __init__(self, base_dir: str | Path | None = None):
        self.base_dir = Path(base_dir) if base_dir is not None else settings.storage_root_path
        self.uploads_dir = self.base_dir / settings.UPLOADS_DIR
        self.covers_dir = self.uploads_dir / settings.COVERS_DIR
        self.books_dir = self.uploads_dir / settings.BOOKS_DIR
        self.pdf_dir = self.books_dir / settings.PDF_DIR
        self.epub_dir = self.books_dir / settings.EPUB_DIR
        self.backgrounds_dir = self.uploads_dir / settings.BACKGROUNDS_DIR
        self.temp_dir = self.uploads_dir / settings.TEMP_DIR
        self._ensure_directories()

    def _ensure_directories(self) -> None:
        for directory in [
            self.uploads_dir,
            self.covers_dir,
            self.books_dir,
            self.pdf_dir,
            self.epub_dir,
            self.backgrounds_dir,
            self.temp_dir,
        ]:
            directory.mkdir(parents=True, exist_ok=True)

    def _safe_name(self, filename: str, kind: str) -> str:
        raw_name = Path(filename).name
        stem = Path(raw_name).stem
        suffix = Path(raw_name).suffix.lower()
        if not stem or not suffix:
            raise StorageError("Invalid filename")
        safe_stem = "".join(ch for ch in stem if ch.isalnum() or ch in {"-", "_"})
        if not safe_stem:
            raise StorageError("Filename contains invalid characters")
        return f"{safe_stem}-{kind}-{os.urandom(4).hex()}{suffix}"

    def _resolve_target_dir(self, kind: str) -> Path:
        if kind == "cover":
            return self.covers_dir
        if kind == "background":
            return self.backgrounds_dir
        if kind == "pdf":
            return self.pdf_dir
        if kind == "epub":
            return self.epub_dir
        return self.temp_dir

    def _validate_upload(self, upload: UploadFile, allowed_extensions: set[str], *, max_size_mb: int = 50) -> None:
        if upload.filename is None:
            raise StorageError("Upload requires a filename.")

        extension = Path(upload.filename).suffix.lower()
        if extension not in allowed_extensions:
            raise StorageError(f"Unsupported file type: {extension}")

        if upload.content_type and upload.content_type.startswith("application/x-executable"):
            raise StorageError("Executable files are not allowed.")

        if max_size_mb <= 0:
            raise StorageError("Max upload size must be greater than zero.")

    def save_upload(
        self,
        upload: UploadFile,
        *,
        kind: str = "book",
        content: bytes | None = None,
    ) -> dict[str, Any]:
        if upload.filename is None:
            raise StorageError("Missing filename")

        allowed = (
            settings.ALLOWED_COVER_EXTENSIONS
            if kind == "cover"
            else settings.ALLOWED_BACKGROUND_EXTENSIONS
            if kind == "background"
            else settings.ALLOWED_BOOK_EXTENSIONS
        )
        self._validate_upload(upload, allowed, max_size_mb=settings.MAX_UPLOAD_SIZE_MB)

        if content is None:
            content = upload.file.read(settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024 + 1)
        if len(content) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
            raise StorageError("Uploaded file exceeds allowed size.")

        checksum = hashlib.sha256(content).hexdigest()
        extension = Path(upload.filename).suffix.lower()
        safe_name = self._safe_name(upload.filename, kind)
        storage_dir = self._resolve_target_dir("pdf" if extension == ".pdf" else "epub" if extension == ".epub" else kind)
        destination = storage_dir / safe_name

        destination.write_bytes(content)

        return {
            "original_filename": upload.filename,
            "stored_filename": safe_name,
            "relative_path": destination.relative_to(self.base_dir).as_posix(),  # same on Windows and Linux
            "file_size": len(content),
            "mime_type": upload.content_type or "application/octet-stream",
            "extension": extension,
            "checksum": checksum,
        }

    def read_file(self, relative_path: str) -> bytes:
        file_path = self._resolve_file_path(relative_path)
        if not file_path.is_file():
            raise StorageNotFoundError("Stored file was not found.")
        return file_path.read_bytes()

    def delete_file(self, relative_path: str) -> None:
        file_path = self._resolve_file_path(relative_path)
        if file_path.exists():
            file_path.unlink()

    def _resolve_file_path(self, relative_path: str) -> Path:
        base_dir = self.base_dir.resolve()
        # Older rows saved on Windows use backslashes; accept them on any OS.
        file_path = (base_dir / relative_path.replace("\\", "/")).resolve()
        try:
            file_path.relative_to(base_dir)
        except ValueError as exc:
            logger.warning("Rejected a local storage path outside the configured root")
            raise StorageError("Invalid storage path.") from exc
        return file_path
