from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_create_read_and_retry_task():
    created = client.post("/tasks", json={"kind": "plan_generation"})
    assert created.status_code == 200
    task = created.json()["data"]
    assert task["status"] == "queued"
    assert task["attempts"] == 0

    fetched = client.get(f"/tasks/{task['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["data"]["id"] == task["id"]

    retried = client.post(f"/tasks/{task['id']}/retry")
    assert retried.status_code == 200
    assert retried.json()["data"]["attempts"] == 1


def test_read_missing_task_returns_unified_error():
    response = client.get("/tasks/not-found")
    assert response.status_code == 404
    body = response.json()
    assert body["data"] is None
    assert body["error"]["code"] == "task_not_found"
