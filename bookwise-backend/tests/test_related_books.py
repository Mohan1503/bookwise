"""The "related books" list on a book's page."""
from __future__ import annotations

from tests.conftest import API, create_admin_item


def test_related_books_fill_the_list_with_the_closest_first(admin):
    client, _, headers, _ = admin
    classics, romance, travel = (
        create_admin_item(client, headers, "categories", name=name, slug=name.lower())["id"]
        for name in ("Classics", "Romance", "Travel")
    )

    def add(slug, categories, rating, publish=True):
        book_id = create_admin_item(
            client, headers, "books", title=slug, slug=slug, category_ids=categories, rating=rating
        )["id"]
        if publish:
            client.post(f"{API}/admin/books/{book_id}/publish", headers=headers)
        return book_id

    book = add("the-book", [classics, romance], 4)
    add("one-shared", [classics], 5)
    add("both-shared", [classics, romance], 3)
    add("other-low", [travel], 2)
    add("other-high", [travel], 4.5)
    add("draft", [classics, romance], 5, publish=False)

    def related(limit):
        return [item["slug"] for item in client.get(f"{API}/books/{book}/related?limit={limit}").json()]

    assert related(4) == ["both-shared", "one-shared", "other-high", "other-low"]
    assert related(2) == ["both-shared", "one-shared"]
