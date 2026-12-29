"""Readers' ratings and reviews, and what visitors without an account can open."""
from __future__ import annotations

from uuid import UUID

from app.models.book import Book
from tests.conftest import API, PDF_BYTES, create_admin_item


def _reader(client, name, email):
    payload = {"full_name": name, "email": email, "password": "securepass123"}
    return {"Authorization": f"Bearer {client.post(f'{API}/auth/register', json=payload).json()['access_token']}"}


def _book(client, headers, slug="reviewed"):
    book_id = create_admin_item(client, headers, "books", title=slug.title(), slug=slug)["id"]
    client.post(f"{API}/admin/books/{book_id}/publish", headers=headers)
    return book_id


def test_ratings_come_only_from_readers(admin):
    client, _, admin_headers, _ = admin
    book_id = _book(client, admin_headers)
    url = f"{API}/reviews/books/{book_id}"
    assert client.get(url).json() == {"average": None, "count": 0, "reviews": [], "mine": None}
    assert client.put(url, json={"rating": 5}).status_code == 401

    asha, ravi = _reader(client, "Asha Rao", "asha@example.com"), _reader(client, "Ravi", "ravi@example.com")
    assert client.put(url, json={"rating": 5, "body": "  Lovely.  "}, headers=asha).status_code == 200
    assert client.put(url, json={"rating": 2, "body": "  "}, headers=ravi).status_code == 200

    body = client.get(url).json()
    assert (body["average"], body["count"], body["mine"]) == (3.5, 2, None)
    assert [(item["reader"], item["body"]) for item in body["reviews"]] == [("Asha", "Lovely.")]
    assert "email" not in str(body) and "Rao" not in str(body)
    assert client.get(f"{API}/reviews/summary").json() == [{"book_id": book_id, "average": 3.5, "count": 2}]


def test_a_reader_has_one_review_and_can_change_or_delete_it(admin):
    client, _, admin_headers, _ = admin
    url = f"{API}/reviews/books/{_book(client, admin_headers)}"
    reader = _reader(client, "Asha", "asha@example.com")
    client.put(url, json={"rating": 1, "body": "Hm"}, headers=reader)
    client.put(url, json={"rating": 4}, headers=reader)
    body = client.get(url, headers=reader).json()
    assert (body["count"], body["average"], body["mine"]["rating"], body["mine"]["body"]) == (1, 4.0, 4, None)
    for bad in ({"rating": 0}, {"rating": 6}, {"rating": 3, "body": "x" * 2001}):
        assert client.put(url, json=bad, headers=reader).status_code == 422
    assert client.delete(url, headers=reader).status_code == 204
    assert client.get(url).json()["count"] == 0


def test_hidden_reviews_count_for_nothing(admin):
    client, _, admin_headers, _ = admin
    book_id = _book(client, admin_headers)
    url = f"{API}/reviews/books/{book_id}"
    reader = _reader(client, "Asha", "asha@example.com")
    review_id = client.put(url, json={"rating": 1, "body": "Spam"}, headers=reader).json()["id"]
    assert client.get(f"{API}/admin/reviews", headers=reader).status_code == 403
    assert client.patch(f"{API}/admin/reviews/{review_id}", json={"is_hidden": True}, headers=reader).status_code == 403

    assert client.patch(f"{API}/admin/reviews/{review_id}", json={"is_hidden": True}, headers=admin_headers).status_code == 204
    client.put(url, json={"rating": 1, "body": "Spam again"}, headers=reader)
    body = client.get(url, headers=reader).json()
    assert (body["count"], body["reviews"], body["mine"]["is_hidden"]) == (0, [], True)
    assert client.get(f"{API}/reviews/summary").json() == []
    assert client.get(f"{API}/admin/reviews", headers=admin_headers).json()[0]["book_title"] == "Reviewed"


def test_unpublished_books_have_no_reviews(admin):
    client, _, admin_headers, _ = admin
    book_id = create_admin_item(client, admin_headers, "books", title="Draft", slug="draft")["id"]
    assert client.get(f"{API}/reviews/books/{book_id}").status_code == 404


def test_visitors_can_open_public_domain_books_only(admin, local_uploads):
    client, test_session, admin_headers, _ = admin
    book_id = _book(client, admin_headers, "classic")
    upload = client.post(
        f"{API}/admin/books/{book_id}/files", files={"file": ("c.pdf", PDF_BYTES, "application/pdf")}, headers=admin_headers,
    )
    url = f"{API}/books/{book_id}/files/{upload.json()['files'][0]['id']}/download"
    assert client.get(url).status_code == 401
    with test_session() as db:
        db.get(Book, UUID(book_id)).rights_status = "Public domain"
        db.commit()
    assert client.get(url).content == PDF_BYTES
    assert client.get(url, headers={"Authorization": "Bearer expired.token"}).status_code == 200
    client.post(f"{API}/admin/books/{book_id}/unpublish", headers=admin_headers)
    assert client.get(url).status_code == 403


def test_the_site_works_before_the_reviews_table_exists(admin, monkeypatch):
    client, _, admin_headers, _ = admin
    book_id = _book(client, admin_headers)
    monkeypatch.setattr("app.routes.v1.reviews._table_found", False)
    monkeypatch.setattr("app.routes.v1.reviews.Review.__tablename__", "not_created_yet")
    for path in ("reviews/summary", f"reviews/books/{book_id}"):
        response = client.get(f"{API}/{path}")
        assert (response.status_code, response.json()["detail"]) == (404, "Reader reviews are not open yet.")
    assert client.get(f"{API}/admin/reviews", headers=admin_headers).status_code == 404
    assert client.get(f"{API}/books/{book_id}").status_code == 200
