"""What readers send to the library: requests, suggestions and books they contribute."""
from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, Index, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class LibraryRequest(Base):
    """A book a reader would like to see here (BOOK), or an idea for the site (SUGGESTION)."""

    __tablename__ = "library_requests"
    __table_args__ = (
        CheckConstraint("kind IN ('BOOK', 'SUGGESTION')", name="ck_library_requests_kind"),
        CheckConstraint("status IN ('NEW', 'PLANNED', 'DONE', 'DECLINED')", name="ck_library_requests_status"),
        Index("ix_library_requests_user_id", "user_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    kind: Mapped[str] = mapped_column(String(20), nullable=False)
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)  # of the wanted book
    author: Mapped[str | None] = mapped_column(String(255), nullable=True)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="NEW", server_default="NEW")
    reply: Mapped[str | None] = mapped_column(Text, nullable=True)  # the admin's answer, shown to the reader
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )


class Contribution(Base):
    """A book a reader offers, with its PDF and cover, until an admin accepts or declines it.

    The files are stored under this row's id, which becomes the book's id when it is accepted,
    so accepting never copies them. After a decision the file columns are cleared: the files then
    belong to the book, or are gone.
    """

    __tablename__ = "contributions"
    __table_args__ = (
        CheckConstraint("status IN ('WAITING', 'ACCEPTED', 'DECLINED')", name="ck_contributions_status"),
        CheckConstraint("rights IN ('OWN', 'PERMISSION', 'PUBLIC_DOMAIN')", name="ck_contributions_rights"),
        Index("ix_contributions_user_id", "user_id"),
        Index("ix_contributions_book_id", "book_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    book_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("books.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    author_name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    language: Mapped[str] = mapped_column(String(50), nullable=False, default="en", server_default="en")
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    rights: Mapped[str] = mapped_column(String(20), nullable=False)  # why the reader may share it
    rights_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    credit_name: Mapped[str] = mapped_column(String(100), nullable=False)  # shown on the book's page
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="WAITING", server_default="WAITING")
    reply: Mapped[str | None] = mapped_column(Text, nullable=True)
    storage_provider: Mapped[str | None] = mapped_column(String(20), nullable=True)
    pdf_path: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    pdf_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    pdf_size: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    pdf_checksum: Mapped[str | None] = mapped_column(String(64), nullable=True)
    cover_path: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
