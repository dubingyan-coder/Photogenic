from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import reset_auth_state
from app.services.profile_service import reset_profile_state

client = TestClient(app)


def setup_function():
    reset_auth_state()
    reset_profile_state()


def auth_headers(account="13800000000"):
    client.post("/auth/code", json={"channel": "phone", "account": account})
    response = client.post("/auth/verify", json={"channel": "phone", "account": account, "code": "123456"})
    token = response.json()["data"]["token"]
    return {"Authorization": f"Bearer {token}"}


def profile_payload(**overrides):
    payload = {
        "expression": "自然女性化",
        "age_range": "25-30",
        "height": "165cm",
        "body_type": "匀称",
        "skin_tone": "中性一白",
        "face_shape": "鹅蛋脸",
        "hair_length": "锁骨发",
        "hair_color": "黑茶色",
        "daily_style": ["简洁", "松弛"],
        "exposure_preference": "低露肤",
        "makeup_skill": "日常熟练",
        "outfit_avoids": ["荧光色"],
        "region_season": "上海春季",
        "privacy_consent": True,
    }
    payload.update(overrides)
    return payload


def test_profile_requires_login():
    response = client.get("/profiles/me")

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_create_read_update_delete_profile():
    headers = auth_headers()
    create_response = client.put("/profiles/me", json=profile_payload(), headers=headers)

    assert create_response.status_code == 200
    created = create_response.json()["data"]
    assert created["user_id"].startswith("mock-phone-")
    assert created["daily_style"] == ["简洁", "松弛"]

    read_response = client.get("/profiles/me", headers=headers)
    assert read_response.status_code == 200
    assert read_response.json()["data"]["id"] == created["id"]

    update_response = client.put(
        "/profiles/me",
        json=profile_payload(hair_color="冷棕色", outfit_avoids=["高饱和大红"]),
        headers=headers,
    )
    assert update_response.status_code == 200
    assert update_response.json()["data"]["id"] == created["id"]
    assert update_response.json()["data"]["hair_color"] == "冷棕色"

    delete_response = client.delete("/profiles/me", headers=headers)
    assert delete_response.status_code == 200
    assert delete_response.json()["data"]["deleted"] is True

    missing_response = client.get("/profiles/me", headers=headers)
    assert missing_response.status_code == 404


def test_profile_is_scoped_to_current_user():
    first_headers = auth_headers("13800000000")
    second_headers = auth_headers("13800000001")

    first_response = client.put("/profiles/me", json=profile_payload(hair_color="黑茶色"), headers=first_headers)
    second_response = client.put("/profiles/me", json=profile_payload(hair_color="冷棕色"), headers=second_headers)

    assert first_response.status_code == 200
    assert second_response.status_code == 200
    assert client.get("/profiles/me", headers=first_headers).json()["data"]["hair_color"] == "黑茶色"
    assert client.get("/profiles/me", headers=second_headers).json()["data"]["hair_color"] == "冷棕色"


def test_privacy_consent_is_required_before_saving_profile():
    response = client.put(
        "/profiles/me",
        json=profile_payload(privacy_consent=False),
        headers=auth_headers(),
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "privacy_consent_required"


def test_profile_completion_blocks_generation_until_required_fields_complete():
    headers = auth_headers()
    empty_response = client.get("/profiles/me/completion", headers=headers)
    empty_completion = empty_response.json()["data"]
    assert empty_completion["can_generate_plan"] is False
    assert empty_completion["completion_rate"] == 0

    client.put("/profiles/me", json=profile_payload(), headers=headers)
    complete_response = client.get("/profiles/me/completion", headers=headers)
    complete_completion = complete_response.json()["data"]
    assert complete_completion["can_generate_plan"] is True
    assert complete_completion["completion_rate"] == 1
    assert complete_completion["missing_fields"] == []
