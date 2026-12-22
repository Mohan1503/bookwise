from __future__ import annotations

import logging
from typing import Any

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from app.core.config import Settings, settings
from app.storage.file_storage import StorageError, StorageNotFoundError

logger = logging.getLogger(__name__)


class FilebaseStorageError(StorageError):
    pass


def _looks_like_pdf(content: bytes) -> bool:
    return content.startswith(b"%PDF-") and b"%%EOF" in content[-1024:]


class FilebaseStorage:
    def __init__(self, *, config: Settings = settings, client: Any | None = None):
        self.bucket = config.FILEBASE_BUCKET
        if client is not None:
            self.client = client
            return
        if not config.FILEBASE_ACCESS_KEY or not config.FILEBASE_SECRET_KEY:
            raise FilebaseStorageError(
                "Filebase credentials are not configured. Set FILEBASE_ACCESS_KEY and FILEBASE_SECRET_KEY."
            )
        self.client = boto3.client(
            "s3",
            endpoint_url=config.FILEBASE_ENDPOINT,
            region_name=config.FILEBASE_REGION,
            aws_access_key_id=config.FILEBASE_ACCESS_KEY,
            aws_secret_access_key=config.FILEBASE_SECRET_KEY,
            config=Config(signature_version="s3v4"),
        )

    @staticmethod
    def _validate_key(key: str) -> None:
        parts = key.split("/")
        if (
            not key
            or key.startswith("/")
            or "\\" in key
            or any(part in {"", ".", ".."} for part in parts)
        ):
            raise FilebaseStorageError("Invalid object key.")

    def upload_pdf(self, key: str, content: bytes) -> None:
        if not _looks_like_pdf(content):
            raise FilebaseStorageError("Only valid PDF content can be uploaded.")
        self.upload_object(key, content, content_type="application/pdf", label="PDF")

    def download_pdf(self, key: str) -> bytes:
        content = self.download_object(key, label="PDF")
        if not _looks_like_pdf(content):
            raise FilebaseStorageError("Stored object is not a valid PDF.")
        return content

    def delete_pdf(self, key: str) -> None:
        self.delete_object(key, label="PDF")

    def upload_object(self, key: str, content: bytes, *, content_type: str, label: str = "file") -> None:
        """Store any private object (PDFs, cover images). No public ACL is set."""
        self._validate_key(key)
        try:
            self.client.put_object(Bucket=self.bucket, Key=key, Body=content, ContentType=content_type)
        except (BotoCoreError, ClientError, OSError) as exc:
            logger.error("Filebase %s upload failed (%s)", label, self._error_code(exc))
            raise FilebaseStorageError(f"Filebase {label} upload failed.") from exc

    def download_object(self, key: str, *, label: str = "file") -> bytes:
        self._validate_key(key)
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
            body = response["Body"]
            try:
                return body.read()
            finally:
                body.close()
        except ClientError as exc:
            if self._is_missing(exc):
                raise StorageNotFoundError(f"Stored {label} was not found.") from exc
            logger.error("Filebase %s download failed (%s)", label, self._error_code(exc))
            raise FilebaseStorageError(f"Filebase {label} download failed.") from exc
        except (BotoCoreError, OSError) as exc:
            logger.error("Filebase %s download failed (%s)", label, self._error_code(exc))
            raise FilebaseStorageError(f"Filebase {label} download failed.") from exc

    def delete_object(self, key: str, *, label: str = "file") -> None:
        self._validate_key(key)
        try:
            self.client.delete_object(Bucket=self.bucket, Key=key)
        except (BotoCoreError, ClientError, OSError) as exc:
            logger.error("Filebase %s deletion failed (%s)", label, self._error_code(exc))
            raise FilebaseStorageError(f"Filebase {label} deletion failed.") from exc

    def object_exists(self, key: str) -> bool:
        self._validate_key(key)
        try:
            self.client.head_object(Bucket=self.bucket, Key=key)
            return True
        except ClientError as exc:
            if self._is_missing(exc):
                return False
            logger.error("Filebase object check failed (%s)", self._error_code(exc))
            raise FilebaseStorageError("Filebase object check failed.") from exc
        except (BotoCoreError, OSError) as exc:
            logger.error("Filebase object check failed (%s)", self._error_code(exc))
            raise FilebaseStorageError("Filebase object check failed.") from exc

    def generate_presigned_download_url(self, key: str, *, expires_in: int = 300) -> str:
        self._validate_key(key)
        if not 1 <= expires_in <= 3600:
            raise ValueError("Presigned URL expiry must be between 1 and 3600 seconds.")
        try:
            return self.client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket, "Key": key},
                ExpiresIn=expires_in,
            )
        except (BotoCoreError, ClientError, OSError) as exc:
            logger.error("Filebase download URL generation failed (%s)", self._error_code(exc))
            raise FilebaseStorageError("Could not generate a Filebase download URL.") from exc

    @classmethod
    def _is_missing(cls, exc: ClientError) -> bool:
        return cls._error_code(exc) in {"404", "NoSuchKey", "NotFound"}

    @staticmethod
    def _error_code(exc: Exception) -> str:
        if isinstance(exc, ClientError):
            return str(exc.response.get("Error", {}).get("Code", "ClientError"))
        if isinstance(exc, BotoCoreError):
            return type(exc).__name__
        return type(exc).__name__
