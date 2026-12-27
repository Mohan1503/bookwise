"""Reading backgrounds: superadmin management, publishing, and reader preferences."""
from tests.conftest import API, PNG_BYTES


def _sign_up(client, email):
    payload = {"full_name": "Reader", "email": email, "password": "reader-pass-123"}
    assert client.post(f"{API}/auth/register", json=payload).status_code == 201
    token = client.post(f"{API}/auth/login", json={"email": email, "password": payload["password"]}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _upload(client, headers, **overrides):
    data = {"name": "Forest", "description": "Green leaves", "category": "Nature", "display_order": "0"}
    data.update(overrides)
    return client.post(
        f"{API}/admin/reading-backgrounds",
        headers=headers,
        data=data,
        files={"file": ("forest.png", PNG_BYTES, "image/png")},
    )


def _publish(client, headers, background_id):
    response = client.post(f"{API}/admin/reading-backgrounds/{background_id}/publish", headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


def test_superadmin_uploads_publishes_and_readers_choose(admin, local_uploads):
    client, _, admin_headers, _ = admin
    reader_headers = _sign_up(client, "reader@example.com")

    created = _upload(client, admin_headers)
    assert created.status_code == 201, created.text
    item = created.json()
    assert item["is_published"] is False and item["is_active"] is True
    assert item["image_url"].startswith(f"/admin/reading-backgrounds/{item['id']}/image")

    # Drafts are invisible to readers, and their images are not served publicly.
    assert client.get(f"{API}/reading-backgrounds").json() == []
    assert client.get(f"{API}/reading-backgrounds/{item['id']}/image").status_code == 404

    # The admin preview works while it is a draft.
    preview = client.get(f"{API}/admin/reading-backgrounds/{item['id']}/image", headers=admin_headers)
    assert preview.status_code == 200 and preview.content == PNG_BYTES

    _publish(client, admin_headers, item["id"])
    listed = client.get(f"{API}/reading-backgrounds").json()
    assert [entry["id"] for entry in listed] == [item["id"]]
    assert client.get(f"{API}/reading-backgrounds/{item['id']}/image").status_code == 200

    # The reader chooses it, and the choice is remembered.
    assert client.get(f"{API}/reader/background", headers=reader_headers).json() == {"background_id": None, "background": None}
    saved = client.put(f"{API}/reader/background", headers=reader_headers, json={"background_id": item["id"]})
    assert saved.status_code == 200 and saved.json()["background_id"] == item["id"]
    restored = client.get(f"{API}/reader/background", headers=reader_headers).json()
    assert restored["background"]["name"] == "Forest"

    # Unpublishing sends readers back to the default.
    client.post(f"{API}/admin/reading-backgrounds/{item['id']}/unpublish", headers=admin_headers)
    assert client.get(f"{API}/reader/background", headers=reader_headers).json() == {"background_id": None, "background": None}
    assert client.get(f"{API}/reading-backgrounds").json() == []


def test_only_superadmins_manage_backgrounds(admin, local_uploads):
    client, _, admin_headers, _ = admin
    reader = _sign_up(client, "not-admin@example.com")

    assert client.get(f"{API}/admin/reading-backgrounds", headers=reader).status_code == 403
    assert _upload(client, reader).status_code == 403
    assert client.get(f"{API}/admin/reading-backgrounds").status_code == 401
    assert _upload(client, admin_headers).status_code == 201


def test_details_order_activation_and_deletion(admin, local_uploads):
    client, _, headers, _ = admin
    first = _upload(client, headers, name="First").json()
    second = _upload(client, headers, name="Second", display_order="5").json()
    _publish(client, headers, first["id"])
    _publish(client, headers, second["id"])

    # Display order controls the reader list.
    assert [b["name"] for b in client.get(f"{API}/reading-backgrounds").json()] == ["First", "Second"]
    updated = client.put(
        f"{API}/admin/reading-backgrounds/{first['id']}",
        headers=headers,
        json={"display_order": 9, "description": "  updated  "},
    )
    assert updated.status_code == 200
    assert updated.json()["display_order"] == 9 and updated.json()["description"] == "updated"
    assert [b["name"] for b in client.get(f"{API}/reading-backgrounds").json()] == ["Second", "First"]

    # Deactivating hides it from readers too.
    client.put(f"{API}/admin/reading-backgrounds/{second['id']}", headers=headers, json={"is_active": False})
    assert [b["name"] for b in client.get(f"{API}/reading-backgrounds").json()] == ["First"]

    # Deleting removes the row and its stored image.
    assert len(list(local_uploads.rglob("*.png"))) == 2
    assert client.delete(f"{API}/admin/reading-backgrounds/{second['id']}", headers=headers).status_code == 204
    assert len(list(local_uploads.rglob("*.png"))) == 1
    assert client.get(f"{API}/admin/reading-backgrounds/{second['id']}/image", headers=headers).status_code == 404


def test_bad_images_are_rejected(admin, local_uploads):
    client, _, headers, _ = admin
    wrong_type = client.post(
        f"{API}/admin/reading-backgrounds",
        headers=headers,
        data={"name": "Bad"},
        files={"file": ("bad.gif", b"GIF89a", "image/gif")},
    )
    assert wrong_type.status_code == 400
    fake_png = client.post(
        f"{API}/admin/reading-backgrounds",
        headers=headers,
        data={"name": "Bad"},
        files={"file": ("fake.png", b"not an image", "image/png")},
    )
    assert fake_png.status_code == 400
    assert client.get(f"{API}/admin/reading-backgrounds", headers=headers).json() == []


def test_readers_cannot_pick_drafts_or_see_others_preferences(admin, local_uploads):
    client, _, headers, _ = admin
    draft = _upload(client, headers).json()
    reader = _sign_up(client, "reader2@example.com")
    other = _sign_up(client, "reader3@example.com")

    refused = client.put(f"{API}/reader/background", headers=reader, json={"background_id": draft["id"]})
    assert refused.status_code == 404

    _publish(client, headers, draft["id"])
    assert client.put(f"{API}/reader/background", headers=reader, json={"background_id": draft["id"]}).status_code == 200
    assert client.get(f"{API}/reader/background", headers=other).json() == {"background_id": None, "background": None}
    assert client.get(f"{API}/reader/background").status_code == 401

    # Choosing the default clears the preference.
    cleared = client.put(f"{API}/reader/background", headers=reader, json={"background_id": None})
    assert cleared.json() == {"background_id": None, "background": None}


def test_required_fields_cannot_be_set_to_null(admin, local_uploads):
    client, _, headers, _ = admin
    item = _upload(client, headers).json()
    url = f"{API}/admin/reading-backgrounds/{item['id']}"
    for field in ("name", "category", "is_active", "display_order"):
        assert client.put(url, headers=headers, json={field: None}).status_code == 422
    assert client.put(url, headers=headers, json={"description": None}).status_code == 200
