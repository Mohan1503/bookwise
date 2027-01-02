"""Study tools (explain, translate, summary, quiz), popular books and admin analytics."""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import pytest

from app.core.config import settings
from app.models.ai_question import AiQuestion
from app.models.book import Book
from app.models.reading_progress import ReadingProgress
from app.models.user import User
from app.models.wishlist import Wishlist
from app.rag import answer, study
from tests.test_ai_reader import (  # noqa: F401 (fixtures)
    API, FakeGroq, _add_book, _events, fake_claude, groq_provider, reader,
)


@pytest.fixture
def groq(groq_provider, monkeypatch):  # noqa: F811
    fake = FakeGroq(parts=["Q: Who?\n", "Correct: x"])
    monkeypatch.setattr(answer, "get_groq_client", lambda: fake)
    return fake


def _study(client, headers, book_id, **body):
    return client.post(f"{API}/ai/study", headers=headers, json={"book_id": str(book_id), **body})


def test_translate_sends_only_the_selected_text(reader, groq):  # noqa: F811
    client, test_session, headers = reader
    with test_session() as db:
        book_id = _add_book(db, indexed=False)
    response = _study(client, headers, book_id, task="translate", language="te", text="  A single man.  ")
    assert response.status_code == 200
    assert [e["type"] for e in _events(response)][-1] == "done"
    system, user = groq.calls[0]["messages"]
    assert "Telugu" in system["content"]
    assert user["content"] == "Passage:\n\nA single man."
    assert groq.calls[0]["reasoning_effort"] == "medium"


def test_simplify_reads_the_page_around_the_selection(reader, groq):  # noqa: F811
    client, test_session, headers = reader
    with test_session() as db:
        book_id = _add_book(db, chunks=30)  # chunk n is on page n + 1
    response = _study(client, headers, book_id, task="simplify", text="He went.", page_from=11)
    events = _events(response)
    assert events[0]["sources"] == [] and events[-1]["type"] == "done"
    system, user = groq.calls[0]["messages"]
    assert "Rewrite it in very simple" in system["content"]
    assert user["content"].startswith("Text around the passage:") and user["content"].endswith("Passage:\n\nHe went.")
    assert "chunk 10" in user["content"] and "chunk 12" not in user["content"]


def test_own_pdf_text_needs_no_library_book(reader, groq, monkeypatch):  # noqa: F811
    client, test_session, headers = reader

    def ask(**body):
        return client.post(f"{API}/ai/study", headers=headers, json=body)

    assert ask(task="quiz").status_code == 422  # only selected text, never a whole PDF
    assert client.post(f"{API}/ai/study", json={"task": "simplify", "text": "Hi"}).status_code == 401
    assert ask(task="simplify", text="He went.", around="Ravi was tired. He went.").status_code == 200
    system, user = groq.calls[0]["messages"]
    assert "document of their own" in system["content"] and "Rewrite it in very simple" in system["content"]
    assert "Ravi was tired." in user["content"]
    monkeypatch.setattr(settings, "AI_REQUESTS_PER_DAY", 1)
    assert ask(task="explain", text="He went.").status_code == 429  # the same limit as library books
    with test_session() as db:
        assert db.query(AiQuestion).one().book_id is None


def test_follow_up_carries_the_conversation(reader, groq):  # noqa: F811
    client, test_session, headers = reader
    with test_session() as db:
        book_id = _add_book(db, indexed=False)
    history = [{"role": "assistant", "content": "He left. " * 400}, {"role": "user", "content": "Why?"},
               {"role": "assistant", "content": "It was late."}]
    body = {"task": "followup", "text": "He went."}
    assert _study(client, headers, book_id, **body).status_code == 422  # no question
    assert _study(client, headers, book_id, task="followup", question="Who?").status_code == 422  # no text
    assert _study(client, headers, book_id, **body, question=" Who? ", history=history).status_code == 200
    messages = groq.calls[0]["messages"]
    assert [m["role"] for m in messages] == ["system", "user", "assistant", "user", "assistant", "user"]
    assert messages[1]["content"] == "Passage:\n\nHe went." and messages[-1]["content"] == "Who?"
    assert len(messages[2]["content"]) == study.TURN_CHARS
    with test_session() as db:
        assert db.query(AiQuestion).count() == 1


def test_telugu_skips_qwen():
    assert any("qwen" in model for model in answer.groq_models("main"))
    assert not any("qwen" in model for model in answer.groq_models("main", "te"))


def test_quiz_uses_only_the_chosen_pages(reader, groq):  # noqa: F811
    client, test_session, headers = reader
    with test_session() as db:
        book_id = _add_book(db, chunks=30)  # chunk n is on page n + 1
    response = _study(client, headers, book_id, task="quiz", page_from=11, page_to=13)
    assert [s["page_start"] for s in _events(response)[0]["sources"]] == [11, 12, 13]
    sent = groq.calls[0]["messages"][1]["content"]
    assert "chunk 10" in sent and "chunk 12" in sent and "chunk 13" not in sent


def test_long_ranges_are_sampled_from_start_to_end(reader):  # noqa: F811
    _, test_session, _ = reader
    with test_session() as db:
        book_id = _add_book(db, chunks=30)
        pages = [p.page_start for p in study.passages_between(db, book_id, None, None)]
    assert len(pages) == study.MAX_PASSAGES
    assert pages[0] == 1 and pages[-1] == 30


def test_study_works_with_claude(reader, fake_claude):  # noqa: F811
    client, test_session, headers = reader
    with test_session() as db:
        book_id = _add_book(db, chunks=3)
    response = _study(client, headers, book_id, task="summary")
    assert _events(response)[-1]["type"] == "done"
    assert "Summarise" in fake_claude.calls[0]["system"]


def test_study_refuses_bad_requests(reader, groq):  # noqa: F811
    client, test_session, headers = reader
    with test_session() as db:
        no_text = _add_book(db, indexed=False)
        book_id = _add_book(db, chunks=3)
    assert _study(client, {}, book_id, task="quiz").status_code == 401
    assert _study(client, headers, book_id, task="explain", text="  ").status_code == 422
    assert _study(client, headers, book_id, task="quiz", page_from=5, page_to=2).status_code == 422
    assert _study(client, headers, book_id, task="quiz", page_from=90).status_code == 422
    assert _study(client, headers, no_text, task="quiz").status_code == 409
    assert _study(client, headers, uuid.uuid4(), task="quiz").status_code == 404
    with test_session() as db:
        assert db.query(AiQuestion).count() == 0  # refused requests don't use up the limit


def test_questions_can_be_answered_in_telugu(reader, groq):  # noqa: F811
    client, test_session, headers = reader
    with test_session() as db:
        book_id = str(_add_book(db))
    client.post(f"{API}/ai/ask", headers=headers, json={"book_id": book_id, "question": "Who?", "language": "te"})
    assert "Telugu" in groq.calls[0]["messages"][0]["content"]


def test_popular_books_come_first(reader):  # noqa: F811
    client, test_session, _ = reader
    with test_session() as db:
        ids = [_add_book(db, indexed=False) for _ in range(3)]
        db.get(Book, ids[0]).rating = 5
        user_id = db.query(User).one().id
        db.add_all([ReadingProgress(user_id=user_id, book_id=ids[1]), Wishlist(user_id=user_id, book_id=ids[1]),
                    Wishlist(user_id=user_id, book_id=ids[2])])
        db.commit()
    items = client.get(f"{API}/books?sort=popular").json()["items"]
    assert [item["id"] for item in items] == [str(ids[1]), str(ids[2]), str(ids[0])]


def test_analytics_counts_use(admin):
    client, test_session, headers, _ = admin
    now = datetime.now(timezone.utc)
    with test_session() as db:
        book_id = _add_book(db)
        user_id = db.query(User).first().id
        db.add(ReadingProgress(user_id=user_id, book_id=book_id, progress_percent=100))
        db.add_all([AiQuestion(user_id=user_id, book_id=book_id, created_at=now - timedelta(days=d)) for d in (0, 0, 20, 60)])
        db.commit()
    data = client.get(f"{API}/admin/analytics", headers=headers).json()
    assert (data["active_readers"], data["books_started"], data["books_finished"]) == (1, 1, 1)
    assert (data["ai_questions"], data["ai_readers"]) == (3, 1)
    assert len(data["ai_by_day"]) == 14 and data["ai_by_day"][-1]["count"] == 2
    assert data["most_asked"][0]["count"] == 3 and data["most_wished"] == []


def test_analytics_is_for_superadmins(reader):  # noqa: F811
    client, _, headers = reader
    assert client.get(f"{API}/admin/analytics", headers=headers).status_code == 403
