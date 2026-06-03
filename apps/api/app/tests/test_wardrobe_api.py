from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import reset_auth_state
from app.services.wardrobe_service import reset_wardrobe_state

client = TestClient(app)


def setup_function():
    reset_auth_state()
    reset_wardrobe_state()


def auth_headers():
    client.post("/auth/code", json={"channel": "phone", "account": "13800000003"})
    response = client.post(
        "/auth/verify",
        json={"channel": "phone", "account": "13800000003", "code": "123456"},
    )
    return {"Authorization": f"Bearer {response.json()['data']['token']}"}


def test_catalog_contains_mvp_categories_and_colors():
    response = client.get("/wardrobe/catalog", headers=auth_headers())

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["categories"]["top"]
    assert data["categories"]["bottom"]
    assert data["categories"]["shoes"]
    assert data["categories"]["bag"]
    assert data["categories"]["accessory"]
    assert data["categories"]["outerwear"]
    assert "白色" in data["colors"]


def test_save_and_read_session_wardrobe():
    headers = auth_headers()
    payload = {
        "context_id": "context-1",
        "items": [
            {"id": "top-shirt-white", "category": "top", "name": "白衬衫", "color": "白色", "is_custom": False},
            {"id": "custom-1", "category": "custom", "name": "银色链条包", "color": "银色", "is_custom": True},
        ],
        "skipped": False,
    }
    save_response = client.put("/wardrobe/sessions", json=payload, headers=headers)

    assert save_response.status_code == 200
    assert len(save_response.json()["data"]["items"]) == 2

    read_response = client.get("/wardrobe/sessions/context-1", headers=headers)
    assert read_response.status_code == 200
    assert read_response.json()["data"]["items"][1]["is_custom"] is True


def test_skip_session_wardrobe_with_quality_warning_state():
    headers = auth_headers()
    response = client.put(
        "/wardrobe/sessions",
        json={"context_id": "context-2", "items": [], "skipped": True},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["data"]["skipped"] is True
    assert response.json()["data"]["items"] == []
