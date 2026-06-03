from pydantic import BaseModel, Field

from app.schemas.domain import PhotoGoal


class PhotoGoalPreset(BaseModel):
    id: str
    label: str
    description: str


class PhotoGoalPresetResponse(BaseModel):
    presets: list[PhotoGoalPreset]


class SessionPhotoGoalPayload(BaseModel):
    context_id: str = Field(min_length=1, max_length=80)
    presets: list[str] = Field(default_factory=list, max_length=12)
    custom_text: str | None = Field(default=None, max_length=300)


class SessionPhotoGoalResponse(BaseModel):
    context_id: str
    goal: PhotoGoal
