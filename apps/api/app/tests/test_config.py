from app.core.config import load_settings_from_env


def test_load_settings_from_env(monkeypatch):
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:3000,https://example.com")
    monkeypatch.setenv("AI_TEXT_SERVICE_ENDPOINT", "https://ai.example.com/text")
    monkeypatch.setenv("UPLOAD_STORAGE_MODE", "mock")

    settings = load_settings_from_env()

    assert settings.app_env == "test"
    assert settings.cors_origins == ["http://localhost:3000", "https://example.com"]
    assert settings.ai_text_service_endpoint == "https://ai.example.com/text"
    assert settings.ai_image_service_endpoint is None
    assert settings.upload_storage_mode == "mock"
