"""Requests, suggestions and books contributed by readers."""
from __future__ import annotations

import pytest

from app.models.community import Contribution
from app.services import contribution_service
from tests.conftest import API, PDF_BYTES, PNG_BYTES, create_admin_item


def _reader(client, name="Asha Rao", email="asha@example.com"):
    payload = {"full_name": name, "email": email, "password": "securepass123"}
    return {"Authorization": f"Bearer {client.post(f'{API}/auth/register', json=payload).json()['access_token']}"}


def _files(folder):
    return [path for path in folder.rglob("*") if path.is_file()]


def _contribute(client, headers, *, pdf=PDF_BYTES, cover=PNG_BYTES, **changes):
    data = {
        "title": "My Village", "author_name": "Asha Rao", "description": "Short stories about life in a small village.",
        "credit_name": "Asha R.", "rights": "OWN", **changes,
    }
    files = {"pdf": ("village.pdf", pdf, "application/pdf"), "cover": ("cover.png", cover, "image/png")}
    return client.post(f"{API}/contributions", data=data, files=files, headers=headers)


def test_a_reader_asks_and_an_admin_answers(admin):
    client, _, admin_headers, _ = admin
    asha, ravi = _reader(client), _reader(client, "Ravi", "ravi@example.com")
    url = f"{API}/requests"
    assert client.post(url, json={"kind": "BOOK", "title": "Emma"}).status_code == 401
    for empty in ({"kind": "BOOK", "title": "  "}, {"kind": "SUGGESTION", "title": "x"}, {"kind": "OTHER", "title": "x"}):
        assert client.post(url, json=empty, headers=asha).status_code == 422
    book = client.post(url, json={"kind": "BOOK", "title": " Emma ", "author": "Jane Austen"}, headers=asha).json()
    client.post(url, json={"kind": "SUGGESTION", "message": "Add poems"}, headers=ravi)
    assert (book["title"], book["status"]) == ("Emma", "NEW")
    assert client.get(f"{API}/admin/waiting", headers=admin_headers).json() == {"requests": 2, "contributions": 0}

    answer = {"status": "DONE", "reply": "It is here now."}
    assert client.get(f"{API}/admin/requests", headers=asha).status_code == 403
    assert client.patch(f"{API}/admin/requests/{book['id']}", json=answer, headers=asha).status_code == 403
    assert client.patch(f"{API}/admin/requests/{book['id']}", json=answer, headers=admin_headers).status_code == 204
    mine = client.get(url, headers=asha).json()
    assert [(item["title"], item["status"], item["reply"]) for item in mine] == [("Emma", "DONE", "It is here now.")]
    assert {item["reader_email"] for item in client.get(f"{API}/admin/requests", headers=admin_headers).json()} == {
        "asha@example.com", "ravi@example.com",
    }
    assert client.delete(f"{url}/{book['id']}", headers=ravi).status_code == 404
    assert client.delete(f"{url}/{book['id']}", headers=asha).status_code == 204


def test_unanswered_requests_are_limited(admin):
    client, _, _, _ = admin
    asha = _reader(client)
    codes = [
        client.post(f"{API}/requests", json={"kind": "BOOK", "title": str(n)}, headers=asha).status_code for n in range(11)
    ]
    assert codes == [201] * 10 + [429]


def test_an_accepted_book_becomes_a_draft_and_names_its_contributor(admin, local_uploads):
    client, _, admin_headers, _ = admin
    asha = _reader(client)
    category = create_admin_item(client, admin_headers, "categories", name="Stories", slug="stories")["id"]
    create_admin_item(client, admin_headers, "books", title="My Village", slug="my-village")
    author = create_admin_item(client, admin_headers, "authors", name="asha rao", slug="asha-rao")["id"]

    sent = _contribute(client, asha, category_id=category)
    assert sent.status_code == 201, sent.text
    url = f"{API}/admin/contributions/{sent.json()['id']}"
    assert client.get(f"{url}/pdf", headers=asha).status_code == 403
    assert client.get(f"{url}/pdf", headers=admin_headers).content == PDF_BYTES
    assert client.get(f"{url}/cover", headers=admin_headers).content == PNG_BYTES
    listed = client.get(f"{API}/admin/contributions", headers=admin_headers).json()[0]
    assert (listed["reader_email"], listed["category"], listed["rights"]) == ("asha@example.com", "Stories", "OWN")

    assert client.post(f"{url}/accept", json={}, headers=asha).status_code == 403
    book_id = client.post(f"{url}/accept", json={"reply": "Thank you!"}, headers=admin_headers).json()["book_id"]
    assert client.post(f"{url}/accept", json={}, headers=admin_headers).status_code == 409
    assert client.post(f"{url}/decline", json={}, headers=admin_headers).status_code == 409
    assert client.delete(f"{API}/contributions/{sent.json()['id']}", headers=asha).status_code == 409

    book = client.get(f"{API}/admin/books/{book_id}", headers=admin_headers).json()
    assert (book["status"], book["slug"], book["authors"][0]["id"]) == ("DRAFT", "my-village-2", author)
    assert client.get(f"{API}/books/{book_id}").status_code == 404
    credit = f"{API}/contributions/books/{book_id}"
    assert client.get(credit).json() == {"contributor": None}
    assert client.get(f"{API}/contributions", headers=asha).json()[0]["is_live"] is False

    client.post(f"{API}/admin/books/{book_id}/publish", headers=admin_headers)
    assert client.get(credit).json() == {"contributor": "Asha R."}
    mine = client.get(f"{API}/contributions", headers=asha).json()[0]
    assert (mine["status"], mine["is_live"], mine["reply"]) == ("ACCEPTED", True, "Thank you!")
    download = f"{API}/books/{book_id}/files/{book['files'][0]['id']}/download"
    assert client.get(download).status_code == 401  # not public domain: readers need an account
    assert client.get(download, headers=asha).content == PDF_BYTES
    assert client.get(f"{API}/books/{book_id}/cover").content == PNG_BYTES

    assert client.delete(f"{API}/admin/books/{book_id}", headers=admin_headers).status_code == 200
    assert client.get(f"{API}/contributions", headers=asha).json()[0]["book_id"] is None
    assert _files(local_uploads) == []


def test_declined_and_withdrawn_books_leave_no_files(admin, local_uploads):
    client, _, admin_headers, _ = admin
    asha, ravi = _reader(client), _reader(client, "Ravi", "ravi@example.com")
    first, second = (_contribute(client, asha).json()["id"] for _ in range(2))
    assert len(_files(local_uploads)) == 4
    url = f"{API}/admin/contributions/{first}"
    assert client.post(f"{url}/decline", json={"reply": "The scan is blurred."}, headers=admin_headers).status_code == 204
    assert client.get(f"{url}/pdf", headers=admin_headers).status_code == 404
    assert client.delete(f"{API}/contributions/{second}", headers=ravi).status_code == 404
    assert client.delete(f"{API}/contributions/{second}", headers=asha).status_code == 204
    assert _files(local_uploads) == []
    mine = client.get(f"{API}/contributions", headers=asha).json()
    assert [(item["status"], item["reply"]) for item in mine] == [("DECLINED", "The scan is blurred.")]


@pytest.mark.parametrize(
    ("changes", "code"),
    [
        ({"pdf": b"not a pdf"}, 400), ({"cover": b"not an image"}, 400), ({"title": "  "}, 422), ({"description": "Short"}, 422),
        ({"rights": "FOUND_ONLINE"}, 422), ({"rights": "PERMISSION"}, 422), ({"pdf": PDF_BYTES + b"0" * (30 * 1024 * 1024)}, 400),
    ],
)
def test_bad_contributions_are_refused_and_leave_nothing(admin, local_uploads, changes, code):
    client, _, admin_headers, _ = admin
    assert _contribute(client, _reader(client), **changes).status_code == code
    assert _files(local_uploads) == []
    assert client.get(f"{API}/admin/contributions", headers=admin_headers).json() == []


def test_waiting_books_are_limited(admin, local_uploads):
    client, _, _, _ = admin
    asha = _reader(client)
    assert [_contribute(client, asha).status_code for _ in range(4)] == [201, 201, 201, 429]


def test_deleting_an_account_removes_waiting_files_but_keeps_the_library(admin, local_uploads):
    client, test_session, admin_headers, _ = admin
    asha = _reader(client)
    accepted, _ = (_contribute(client, asha).json()["id"] for _ in range(2))
    client.post(f"{API}/admin/contributions/{accepted}/accept", json={}, headers=admin_headers)
    assert client.post(f"{API}/users/me/delete", json={"password": "securepass123"}, headers=asha).status_code == 204
    assert len(_files(local_uploads)) == 2
    assert client.get(f"{API}/admin/books/{accepted}", headers=admin_headers).status_code == 200
    with test_session() as db:
        assert db.query(Contribution).count() == 0


def test_the_site_works_before_the_migration(admin, monkeypatch):
    client, test_session, admin_headers, _ = admin
    monkeypatch.setattr(contribution_service, "_tables_found", False)
    Contribution.__table__.drop(test_session.kw["bind"])
    asha = _reader(client)
    assert client.get(f"{API}/contributions", headers=asha).status_code == 404
    assert client.get(f"{API}/admin/waiting", headers=admin_headers).status_code == 404
    assert client.post(f"{API}/users/me/delete", json={"password": "securepass123"}, headers=asha).status_code == 204
