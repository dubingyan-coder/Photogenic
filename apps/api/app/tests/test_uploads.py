from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_upload_image_accepts_supported_type():
    response = client.post(
        "/uploads/images",
        files={"file": ("place.png", b"fake-image", "image/png")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["error"] is None
    assert body["data"]["filename"] == "place.png"
    assert body["data"]["size"] == len(b"fake-image")


def test_upload_image_rejects_unsupported_type():
    response = client.post(
        "/uploads/images",
        files={"file": ("place.txt", b"text", "text/plain")},
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "unsupported_file_type"
