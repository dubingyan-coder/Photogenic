from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.domain import UserProfile


class UserProfilePayload(BaseModel):
    expression: str = Field(min_length=1, max_length=40)
    age_range: str = Field(min_length=1, max_length=40)
    height: str = Field(min_length=1, max_length=40)
    body_type: str = Field(min_length=1, max_length=40)
    skin_tone: str = Field(min_length=1, max_length=40)
    face_shape: str = Field(min_length=1, max_length=40)
    hair_length: str = Field(min_length=1, max_length=40)
    hair_color: str = Field(min_length=1, max_length=40)
    daily_style: list[str] = Field(default_factory=list, max_length=8)
    exposure_preference: str = Field(min_length=1, max_length=40)
    makeup_skill: str = Field(min_length=1, max_length=40)
    outfit_avoids: list[str] = Field(default_factory=list, max_length=12)
    region_season: str = Field(min_length=1, max_length=80)
    privacy_consent: bool


class UserProfileResponse(UserProfile):
    pass


class ProfileCompletionResponse(BaseModel):
    required_total: int
    completed_total: int
    completion_rate: float
    missing_fields: list[str] = Field(default_factory=list)
    can_generate_plan: bool
    updated_at: datetime | None = None
