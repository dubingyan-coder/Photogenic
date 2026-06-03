from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import reset_auth_state

client = TestClient(app)


def setup_function():
    reset_auth_state()


def auth_headers():
    client.post("/auth/code", json={"channel": "phone", "account": "13800000002"})
    response = client.post(
        "/auth/verify",
        json={"channel": "phone", "account": "13800000002", "code": "123456"},
    )
    return {"Authorization": f"Bearer {response.json()['data']['token']}"}


def test_search_places_returns_candidates():
    response = client.get("/places/search?query=Arabica", headers=auth_headers())

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["candidates"][0]["name"] == "上海 % Arabica 武康路店"
    assert data["candidates"][0]["photo_spots"]


def test_search_places_returns_fallback_templates_when_no_result():
    response = client.get("/places/search?query=不存在的地点", headers=auth_headers())

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["candidates"] == []
    assert data["fallback_templates"][0]["id"].startswith("template-")


def test_read_place_detail_and_manual_place():
    headers = auth_headers()
    detail_response = client.get("/places/place-anfu-road", headers=headers)

    assert detail_response.status_code == 200
    assert detail_response.json()["data"]["indoor_outdoor"] == "outdoor"

    manual_response = client.post(
        "/places/manual",
        json={
            "name": "用户补充咖啡店",
            "address": "上海市测试路 8 号",
            "decoration_style": "复古木质小店",
            "dominant_colors": ["棕色", "绿色"],
            "lighting": "窗边自然光",
            "indoor_outdoor": "indoor",
            "photo_spots": ["窗边双人桌"],
        },
        headers=headers,
    )
    assert manual_response.status_code == 200
    assert manual_response.json()["data"]["id"].startswith("manual-")


def test_place_api_requires_login():
    response = client.get("/places/search?query=Arabica")

    assert response.status_code == 401
