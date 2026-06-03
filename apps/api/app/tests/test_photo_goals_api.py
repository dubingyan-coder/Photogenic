from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import reset_auth_state
from app.services.photo_goal_service import reset_photo_goal_state

client = TestClient(app)


def setup_function():
    reset_auth_state()
    reset_photo_goal_state()


def auth_headers():
    client.post("/auth/code", json={"channel": "phone", "account": "13800000004"})
    response = client.post(
        "/auth/verify",
        json={"channel": "phone", "account": "13800000004", "code": "123456"},
    )
    return {"Authorization": f"Bearer {response.json()['data']['token']}"}


def test_photo_goal_presets_include_mvp_options():
    response = client.get("/photo-goals/presets", headers=auth_headers())

    assert response.status_code == 200
    labels = [preset["label"] for preset in response.json()["data"]["presets"]]
    assert labels == [
        "显瘦",
        "甜美",
        "清冷",
        "高级",
        "松弛",
        "氛围感",
        "自然日常",
        "博主感",
        "甜酷",
        "复古",
        "少女感",
        "成熟感",
    ]


def test_save_and_read_session_photo_goal():
    headers = auth_headers()
    save_response = client.put(
        "/photo-goals/sessions",
        json={
            "context_id": "context-1",
            "presets": ["slim", "relaxed"],
            "custom_text": "想要自然街拍，不要太摆拍",
        },
        headers=headers,
    )

    assert save_response.status_code == 200
    assert save_response.json()["data"]["goal"]["presets"] == ["slim", "relaxed"]

    read_response = client.get("/photo-goals/sessions/context-1", headers=headers)
    assert read_response.status_code == 200
    assert read_response.json()["data"]["goal"]["custom_text"] == "想要自然街拍，不要太摆拍"


def test_photo_goal_requires_known_preset_or_custom_text():
    headers = auth_headers()
    empty_response = client.put(
        "/photo-goals/sessions",
        json={"context_id": "context-1", "presets": [], "custom_text": ""},
        headers=headers,
    )
    assert empty_response.status_code == 422
    assert empty_response.json()["error"]["code"] == "photo_goal_required"

    invalid_response = client.put(
        "/photo-goals/sessions",
        json={"context_id": "context-1", "presets": ["unknown"], "custom_text": ""},
        headers=headers,
    )
    assert invalid_response.status_code == 422
    assert invalid_response.json()["error"]["code"] == "invalid_photo_goal"
