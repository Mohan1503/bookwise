"""Deleting books and users must clean up readers' data, never block on it."""
from __future__ import annotations

from datetime import date, datetime, timezone
from uuid import UUID

from sqlalchemy import func, select

from app.database.base import Base
from app.models.ai_question import AiQuestion
from app.models.audit_log import AuditLog
from app.models.book import Book
from app.models.bookmark import Bookmark
from app.models.highlight import Highlight
from app.models.reading_progress import ReadingProgress
from app.models.review import Review
from app.models.user import User
from app.models.wishlist import Wishlist
from tests.conftest import API, create_admin_item


def _reader(client, email="reader@example.com"):
    registration = client.post(
        f"{API}/auth/register",
        json={"full_name": "Avid Reader", "email": email, "password": "securepass123"},
    )
    assert registration.status_code == 201, registration.text
    return {"Authorization": f"Bearer {registration.json()['access_token']}"}


def _published_book(client, admin_headers, slug):
    book_id = create_admin_item(client, admin_headers, "books", title=slug.title(), slug=slug)["id"]
    assert client.post(f"{API}/admin/books/{book_id}/publish", headers=admin_headers).status_code == 200
    return book_id


def _reader_activity(client, test_session, reader_headers, book_id, email="reader@example.com"):
    """Wishlist, reading progress, a bookmark and an audit-log entry for one book."""
    assert client.post(f"{API}/wishlist", json={"book_id": book_id}, headers=reader_headers).status_code == 201
    saved = client.put(
        f"{API}/reader/progress",
        json={"book_id": book_id, "current_page": 3, "progress_percent": 10},
        headers=reader_headers,
    )
    assert saved.status_code == 200
    with test_session() as db:
        user = db.query(User).filter_by(email=email).one()
        db.add(Bookmark(user_id=user.id, book_id=UUID(book_id), page_number=3))
        db.add(Review(user_id=user.id, book_id=UUID(book_id), rating=5))
        db.add(AuditLog(user_id=user.id, book_id=UUID(book_id), entity_type="book", entity_id=book_id, action="read"))
        db.commit()


def test_admin_can_delete_a_book_readers_have_saved_and_read(admin, local_uploads):
    client, test_session, admin_headers, _ = admin
    book_id = _published_book(client, admin_headers, "well-loved")
    reader = _reader(client)
    _reader_activity(client, test_session, reader, book_id)

    response = client.delete(f"{API}/admin/books/{book_id}", headers=admin_headers)

    assert response.status_code == 200, response.text
    assert client.get(f"{API}/admin/books/{book_id}", headers=admin_headers).status_code == 404
    assert client.get(f"{API}/wishlist", headers=reader).json() == []
    assert client.get(f"{API}/reader/progress", headers=reader).json() == []
    with test_session() as db:
        assert db.query(Bookmark).count() == 0
        log = db.query(AuditLog).one()  # history is kept, just no longer linked to the book
        assert log.book_id is None
        assert db.query(User).filter_by(email="reader@example.com").count() == 1


def test_deleting_a_user_removes_their_reading_data_but_keeps_books_they_uploaded(admin, local_uploads):
    client, test_session, admin_headers, admin_id = admin
    book_id = _published_book(client, admin_headers, "admin-upload")  # uploaded_by = the admin
    reader = _reader(client)
    _reader_activity(client, test_session, reader, book_id)

    with test_session() as db:
        db.delete(db.query(User).filter_by(email="reader@example.com").one())
        db.delete(db.get(User, UUID(admin_id)))
        db.commit()

    with test_session() as db:
        book = db.get(Book, UUID(book_id))
        assert book is not None, "deleting the uploader must not delete their books"
        assert book.uploaded_by is None
        assert db.query(Wishlist).count() == 0
        assert db.query(ReadingProgress).count() == 0
        assert db.query(Bookmark).count() == 0
        assert db.query(AuditLog).one().user_id is None


def _rows_owned_by(db, user_id):
    """Every table that points at a user, so a table added later is checked too."""
    owned = {}
    for table in Base.metadata.sorted_tables:
        for column in table.columns:
            if any(key.column.table.name == "users" for key in column.foreign_keys):
                rows = db.execute(select(func.count()).select_from(table).where(column == user_id)).scalar_one()
                owned[f"{table.name}.{column.name}"] = rows
    return owned


def test_reader_can_delete_their_account_and_everything_saved(admin, local_uploads):
    client, test_session, admin_headers, _ = admin
    book_id = _published_book(client, admin_headers, "kept-book")
    leaver = _reader(client)
    _reader_activity(client, test_session, leaver, book_id)
    stayer = _reader(client, "stays@example.com")
    _reader_activity(client, test_session, stayer, book_id, "stays@example.com")
    today = date.today()
    assert client.put(f"{API}/reader/goal", json={"year": today.year, "target": 5}, headers=leaver).status_code == 200
    with test_session() as db:
        leaver_id = db.query(User).filter_by(email="reader@example.com").one().id
        stayer_id = db.query(User).filter_by(email="stays@example.com").one().id
        db.add(Highlight(user_id=leaver_id, book_id=UUID(book_id), page_number=1, text="x", color="yellow", rects=[]))
        db.add(AiQuestion(user_id=leaver_id, book_id=UUID(book_id), created_at=datetime.now(timezone.utc)))
        db.commit()
        kept = _rows_owned_by(db, stayer_id)

    url = f"{API}/users/me/delete"
    assert client.post(url, json={"password": "wrong-password"}, headers=leaver).status_code == 400
    assert client.get(f"{API}/users/me", headers=leaver).status_code == 200
    assert client.post(url, json={"password": "securepass123"}, headers=leaver).status_code == 204

    assert client.get(f"{API}/users/me", headers=leaver).status_code == 401
    login = client.post(f"{API}/auth/login", json={"email": "reader@example.com", "password": "securepass123"})
    assert login.status_code == 401
    with test_session() as db:
        assert set(_rows_owned_by(db, leaver_id).values()) == {0}
        assert _rows_owned_by(db, stayer_id) == kept
        assert db.get(Book, UUID(book_id)) is not None
    _reader(client)  # the address can be used for a new account


def test_admin_account_cannot_be_deleted_from_the_profile(admin):
    client, _, headers, _ = admin
    response = client.post(f"{API}/users/me/delete", json={"password": "admin-pass-123"}, headers=headers)
    assert response.status_code == 403
    assert client.get(f"{API}/users/me", headers=headers).status_code == 200
