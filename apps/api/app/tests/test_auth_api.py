from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import reset_auth_state

client = TestClient(app)


def setup_function():
    reset_auth_state()


def test_phone_code_login_refresh_and_logout():
    code_response = client.post("/auth/code", json={"channel": "phone", "account": "13800000000"})
    assert code_response.status_code == 200
    assert code_response.json()["data"]["mock_code"] == "123456"

    login_response = client.post(
        "/auth/verify",
        json={"channel": "phone", "account": "13800000000", "code": "123456"},
    )
    assert login_response.status_code == 200
    session = login_response.json()["data"]
    assert session["token"].startswith("access-")

    refresh_response = client.post(
        "/auth/refresh",
        json={"refresh_token": session["refresh_token"]},
    )
    assert refresh_response.status_code == 200
    assert refresh_response.json()["data"]["token"] != session["token"]

    logout_response = client.post(
        "/auth/logout",
        json={"refresh_token": refresh_response.json()["data"]["refresh_token"]},
    )
    assert logout_response.status_code == 200
    assert logout_response.json()["data"]["ok"] is True


def test_email_login_and_invalid_code_error():
    client.post("/auth/code", json={"channel": "email", "account": "user@example.com"})
    response = client.post(
        "/auth/verify",
        json={"channel": "email", "account": "user@example.com", "code": "000000"},
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "invalid_code"


def test_code_request_rate_limit():
    first = client.post("/auth/code", json={"channel": "phone", "account": "13800000001"})
    assert first.status_code == 200

    second = client.post("/auth/code", json={"channel": "phone", "account": "13800000001"})
    assert second.status_code == 429
    assert second.json()["error"]["code"] == "code_rate_limited"
