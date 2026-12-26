"""Reading streak, activity calendar and yearly goal."""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from app.services.reading_activity_service import ReadingActivityService, streaks
from tests.conftest import API, create_admin_item

TODAY = datetime.now(timezone.utc).date()


def _register(client, email="reader@example.com"):
    response = client.post(
        f"{API}/auth/register", json={"full_name": "Avid Reader", "email": email, "password": "securepass123"}
    )
    return {"Authorization": f"Bearer {response.json()['access_token']}"}, response.json()["user"]["id"]


def _stats(client, headers):
    response = client.get(f"{API}/reader/stats?today={TODAY}", headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


def test_streaks_count_consecutive_days():
    day = date(2026, 3, 1)
    run = [day + timedelta(days=offset) for offset in (-9, -8, -7, -6, -1, 0)]
    assert streaks([], day) == (0, 0)
    assert streaks(run, day) == (2, 4)
    assert streaks(run[:-1], day) == (1, 4)  # not read yet today: yesterday keeps it alive
    assert streaks(run, day + timedelta(days=2)) == (0, 4)


def test_activity_needs_sign_in_and_todays_date(api_client):
    client, _ = api_client
    headers, _ = _register(client)
    assert client.get(f"{API}/reader/stats?today={TODAY}").status_code == 401
    assert client.post(f"{API}/reader/activity", json={"day": str(TODAY)}).status_code == 401
    old = str(TODAY - timedelta(days=5))
    assert client.post(f"{API}/reader/activity", json={"day": old}, headers=headers).status_code == 422
    assert client.post(f"{API}/reader/activity", json={"day": str(TODAY), "pages": 0}, headers=headers).status_code == 422


def test_pages_add_up_per_day_and_stay_private(api_client):
    client, test_session = api_client
    headers, user_id = _register(client)
    other, _ = _register(client, "other@example.com")
    for pages in (2, 3):
        saved = client.post(f"{API}/reader/activity", json={"day": str(TODAY), "pages": pages}, headers=headers)
        assert saved.status_code == 204
    from uuid import UUID

    with test_session() as db:
        ReadingActivityService(db).record(UUID(user_id), TODAY - timedelta(days=1), 4)

    stats = _stats(client, headers)
    assert stats["days"] == [
        {"day": str(TODAY - timedelta(days=1)), "pages": 4},
        {"day": str(TODAY), "pages": 5},
    ]
    assert (stats["current_streak"], stats["longest_streak"], stats["read_today"]) == (2, 2, True)
    assert _stats(client, other)["days"] == []


def test_goal_counts_each_finished_book_once(admin):
    client, _, admin_headers, _ = admin
    book_id = create_admin_item(client, admin_headers, "books", title="Goal Book", slug="goal-book")["id"]
    client.post(f"{API}/admin/books/{book_id}/publish", headers=admin_headers)
    headers, _ = _register(client)
    finish = {"day": str(TODAY), "pages": 1, "book_id": book_id}

    # Claiming a book is finished isn't enough: the saved progress must say so.
    client.post(f"{API}/reader/activity", json=finish, headers=headers)
    assert _stats(client, headers)["goal"] == {"year": TODAY.year, "target": None, "finished": 0}

    client.put(f"{API}/reader/progress", json={"book_id": book_id, "progress_percent": 100}, headers=headers)
    for _ in range(2):
        assert client.post(f"{API}/reader/activity", json=finish, headers=headers).status_code == 204

    def set_goal(target):
        return client.put(f"{API}/reader/goal", json={"year": TODAY.year, "target": target}, headers=headers)

    assert set_goal(12).json() == {"year": TODAY.year, "target": 12, "finished": 1}
    assert set_goal(20).json()["target"] == 20
    assert set_goal(0).status_code == 422
    assert set_goal(None).json()["target"] is None
