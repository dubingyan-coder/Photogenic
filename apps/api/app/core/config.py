import os

from pydantic import BaseModel


class Settings(BaseModel):
    app_env: str = "local"
    cors_origins: list[str] = ["http://localhost:3000"]
    ai_text_service_endpoint: str | None = None
    ai_image_service_endpoint: str | None = None
    poi_service_endpoint: str | None = None
    weather_service_endpoint: str | None = None
    email_service_endpoint: str | None = None
    sms_service_endpoint: str | None = None
    upload_storage_mode: str = "mock"


def _split_csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


def load_settings_from_env() -> Settings:
    return Settings(
        app_env=os.getenv("APP_ENV", "local"),
        cors_origins=_split_csv(os.getenv("CORS_ORIGINS", "http://localhost:3000")),
        ai_text_service_endpoint=os.getenv("AI_TEXT_SERVICE_ENDPOINT") or None,
        ai_image_service_endpoint=os.getenv("AI_IMAGE_SERVICE_ENDPOINT") or None,
        poi_service_endpoint=os.getenv("POI_SERVICE_ENDPOINT") or None,
        weather_service_endpoint=os.getenv("WEATHER_SERVICE_ENDPOINT") or None,
        email_service_endpoint=os.getenv("EMAIL_SERVICE_ENDPOINT") or None,
        sms_service_endpoint=os.getenv("SMS_SERVICE_ENDPOINT") or None,
        upload_storage_mode=os.getenv("UPLOAD_STORAGE_MODE", "mock"),
    )


settings = load_settings_from_env()
