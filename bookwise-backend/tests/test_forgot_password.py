import httpx
import pytest

from app.core.config import settings
from app.routes.v1 import auth as auth_routes
from app.services import email_service
from tests.conftest import API

EMAIL = "reader@example.com"
PASSWORD = "reader-pass-123"
NEW = "a-brand-new-pass"


@pytest.fixture
def mail(monkeypatch):
    """Email switched on, with the messages kept here instead of being sent."""
    sent = []
    monkeypatch.setattr(settings, "BREVO_API_KEY", "test-key")
    monkeypatch.setattr(settings, "EMAIL_FROM", "library@example.com")
    monkeypatch.setattr(settings, "FRONTEND_URL", "https://site.example/")

    def post(url, **kwargs):
        sent.append(kwargs)
        return httpx.Response(201, json={"messageId": "1"})

    monkeypatch.setattr(email_service.httpx, "post", post)
    return sent


def _register(client, email=EMAIL):
    body = {"full_name": "Reader <b>", "email": email, "password": PASSWORD}
    response = client.post(f"{API}/auth/register", json=body)
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _forgot(client, email=EMAIL):
    return client.post(f"{API}/auth/forgot-password", json={"email": email})


def _reset(client, token, password=NEW):
    return client.post(f"{API}/auth/reset-password", json={"token": token, "new_password": password})


def _login(client, password):
    return client.post(f"{API}/auth/login", json={"email": EMAIL, "password": password}).status_code


def _token(mail):
    return mail[-1]["json"]["textContent"].split("#token=")[1].split()[0]


def test_reset_link_changes_the_password_once_and_signs_out_everywhere(api_client, mail):
    client, _ = api_client
    signed_in = _register(client)
    assert _forgot(client, EMAIL.upper()).status_code == 202
    message = mail[0]["json"]
    assert message["to"] == [{"email": EMAIL}]
    assert "https://site.example/reset-password#token=" in message["textContent"]
    assert "<b>" not in message["htmlContent"]

    token = _token(mail)
    assert _reset(client, token, "short").status_code == 422
    assert _reset(client, token).status_code == 204
    assert _login(client, PASSWORD) == 401
    assert _login(client, NEW) == 200
    assert client.get(f"{API}/users/me", headers=signed_in).status_code == 401
    assert _reset(client, token, "another-password").status_code == 400


def test_unknown_address_gets_the_same_answer_and_no_email(api_client, mail):
    client, _ = api_client
    _register(client)
    known, unknown = _forgot(client), _forgot(client, "nobody@example.com")
    assert (known.status_code, known.json()) == (unknown.status_code, unknown.json())
    assert len(mail) == 1


def test_expired_changed_and_swapped_tokens_are_refused(api_client, mail, monkeypatch):
    client, _ = api_client
    headers = _register(client)
    sign_in_token = headers["Authorization"].split()[1]
    _forgot(client)
    token = _token(mail)
    payload, signature = token.split(".")
    for bad in ("nonsense", f"{payload}.x", f"{payload}x.{signature}", sign_in_token, "é.é"):
        assert _reset(client, bad).status_code == 400
    assert client.get(f"{API}/users/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401

    # A new email address ends links sent to the old one.
    client.patch(f"{API}/users/me", json={"full_name": "Reader", "email": "new@example.com"}, headers=headers)
    assert _reset(client, token).status_code == 400

    monkeypatch.setattr(settings, "PASSWORD_RESET_MINUTES", -1)
    _forgot(client, "new@example.com")
    assert _reset(client, _token(mail)).status_code == 400


def test_requests_are_limited(api_client, mail, monkeypatch):
    client, _ = api_client
    _register(client)
    for _ in range(auth_routes.MAX_RESETS_PER_ADDRESS):
        assert _forgot(client).status_code == 202
    blocked = _forgot(client)
    assert blocked.status_code == 429
    assert blocked.json()["detail"].startswith("Too many reset requests")
    assert _login(client, PASSWORD) == 200


def test_reset_ends_a_sign_in_pause(api_client, mail):
    client, _ = api_client
    _register(client)
    while _login(client, "wrong-password") != 429:
        pass
    _forgot(client)
    assert _reset(client, _token(mail)).status_code == 204
    assert _login(client, NEW) == 200


def test_email_problems(api_client, mail, monkeypatch):
    client, _ = api_client
    _register(client)
    monkeypatch.setattr(email_service.httpx, "post", lambda *a, **k: httpx.Response(401, text="no"))
    assert _forgot(client).status_code == 202

    def offline(*_args, **_kwargs):
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(email_service.httpx, "post", offline)
    assert _forgot(client).status_code == 202
    monkeypatch.setattr(settings, "BREVO_API_KEY", "")
    assert _forgot(client).status_code == 503
