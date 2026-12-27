"""Two saves for the same reader and book arriving together must leave one row."""
from __future__ import annotations

from sqlalchemy import func, select

from app.models.reading_progress import ReadingProgress
from app.models.wishlist import Wishlist
from app.routes.v1 import reader, wishlist
from tests.conftest import API, create_admin_item


def _published_book(client, headers):
    book_id = create_admin_item(client, headers, "books", title="Emma", slug="emma")["id"]
    client.post(f"{API}/admin/books/{book_id}/publish", headers=headers)
    return book_id


def _miss_first_lookup(monkeypatch, module, name):
    """Make the first lookup find nothing, as if the other save hadn't finished yet."""
    real, calls = getattr(module, name), []

    def lookup(*args):
        calls.append(args)
        return None if len(calls) == 1 else real(*args)

    monkeypatch.setattr(module, name, lookup)


def test_simultaneous_progress_saves_keep_one_row(admin, monkeypatch):
    client, test_session, headers, _ = admin
    book_id = _published_book(client, headers)
    url = f"{API}/reader/progress"
    first = {"book_id": book_id, "current_page": 3, "progress_percent": 10}
    assert client.put(url, headers=headers, json=first).status_code == 200

    _miss_first_lookup(monkeypatch, reader, "_find_progress")
    second = client.put(url, headers=headers, json={**first, "current_page": 5, "progress_percent": 20})
    assert second.status_code == 200, second.text
    assert second.json()["current_page"] == 5
    assert second.json()["book"]["title"] == "Emma"

    with test_session() as db:
        assert db.execute(select(func.count(ReadingProgress.id))).scalar_one() == 1
    assert client.get(f"{url}/{book_id}", headers=headers).json()["progress_percent"] == 20


def test_simultaneous_wishlist_saves_keep_one_row(admin, monkeypatch):
    client, test_session, headers, _ = admin
    book_id = _published_book(client, headers)
    assert client.post(f"{API}/wishlist", headers=headers, json={"book_id": book_id}).status_code == 201

    _miss_first_lookup(monkeypatch, wishlist, "_find_entry")
    again = client.post(f"{API}/wishlist", headers=headers, json={"book_id": book_id})
    assert again.status_code == 201 and again.json()["title"] == "Emma"

    with test_session() as db:
        assert db.execute(select(func.count(Wishlist.id))).scalar_one() == 1
    assert client.delete(f"{API}/wishlist/{book_id}", headers=headers).status_code == 204
    assert client.get(f"{API}/wishlist", headers=headers).json() == []
