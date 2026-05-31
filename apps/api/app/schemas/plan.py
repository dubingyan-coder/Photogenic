from pydantic import BaseModel, Field


class PlaceInput(BaseModel):
    name: str = Field(min_length=1)
    city: str | None = None


class PhotoGoalInput(BaseModel):
    presets: list[str] = Field(default_factory=list)
    custom_text: str | None = None


class PlanGenerateRequest(BaseModel):
    place: PlaceInput
    wardrobe_items: list[str] = Field(default_factory=list)
    photo_goal: PhotoGoalInput


class ChecklistItem(BaseModel):
    id: str
    label: str
    category: str


class PlanResponse(BaseModel):
    id: str
    title: str
    summary: str
    checklist: list[ChecklistItem]
