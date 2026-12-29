from app.core import login_guard
from tests.conftest import API

EMAIL = "reader@example.com"
PASSWORD = "reader-pass-123"


def _register(client, password=PASSWORD):
    return client.post(f"{API}/auth/register", json={"full_name": "Reader", "email": EMAIL, "password": password})


def _login(client, password, email=EMAIL):
    return client.post(f"{API}/auth/login", json={"email": email, "password": password})


def _headers(response):
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_short_passwords_are_refused(api_client):
    client, _ = api_client
    assert _register(client, "seven77").status_code == 422
    assert _register(client, "eight888").status_code == 201


def test_repeated_wrong_passwords_lock_only_that_account(api_client):
    client, _ = api_client
    _register(client)
    for _ in range(login_guard.MAX_ATTEMPTS):
        assert _login(client, "wrong-password").status_code == 401
    blocked = _login(client, PASSWORD)
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    # Another spelling of the same address is the same account; other accounts are unaffected.
    assert _login(client, PASSWORD, email=EMAIL.upper()).status_code == 429
    assert _login(client, PASSWORD, email="other@example.com").status_code == 401


def test_lock_ends_after_the_wait(api_client, monkeypatch):
    client, _ = api_client
    _register(client)
    for _ in range(login_guard.MAX_ATTEMPTS):
        _login(client, "wrong-password")
    now = login_guard.time.monotonic()
    monkeypatch.setattr(login_guard.time, "monotonic", lambda: now + login_guard.WINDOW_SECONDS + 1)
    assert _login(client, PASSWORD).status_code == 200


def test_signing_in_forgets_earlier_mistakes(api_client):
    client, _ = api_client
    _register(client)
    for _ in range(3):
        for _ in range(login_guard.MAX_ATTEMPTS - 1):
            _login(client, "wrong-password")
        assert _login(client, PASSWORD).status_code == 200


def test_changing_password_signs_out_other_devices(api_client):
    client, _ = api_client
    other_device = _headers(_register(client))
    this_device = _headers(_login(client, PASSWORD))
    body = {"current_password": PASSWORD, "new_password": "a-new-password"}
    changed = client.post(f"{API}/users/me/password", json=body, headers=this_device)
    assert changed.status_code == 200
    assert client.get(f"{API}/users/me", headers=_headers(changed)).status_code == 200
    assert client.get(f"{API}/users/me", headers=other_device).status_code == 401
    assert client.get(f"{API}/users/me", headers=this_device).status_code == 401
    assert _login(client, PASSWORD).status_code == 401
    assert _login(client, "a-new-password").status_code == 200


def test_changing_password_needs_the_current_one(api_client):
    client, _ = api_client
    headers = _headers(_register(client))
    url = f"{API}/users/me/password"
    assert client.post(url, json={"current_password": PASSWORD, "new_password": "a-new-password"}).status_code == 401
    assert client.post(url, json={"current_password": PASSWORD, "new_password": "short"}, headers=headers).status_code == 422
    assert client.post(url, json={"current_password": PASSWORD, "new_password": PASSWORD}, headers=headers).status_code == 400
    wrong = {"current_password": "wrong-password", "new_password": "a-new-password"}
    for _ in range(login_guard.MAX_ATTEMPTS):
        assert client.post(url, json=wrong, headers=headers).status_code == 400
    assert client.post(url, json=wrong, headers=headers).status_code == 429
    assert _login(client, PASSWORD).status_code == 200
