from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_generate_mock_plan():
    response = client.post(
        "/plans/generate",
        json={
            "place": {"name": "测试咖啡店", "city": "上海"},
            "wardrobe_items": ["白衬衫", "牛仔裤"],
            "photo_goal": {"presets": ["松弛", "显瘦"], "custom_text": "自然一点"},
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == "mock-plan-001"
    assert body["checklist"]
