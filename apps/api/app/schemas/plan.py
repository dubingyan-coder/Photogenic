from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.schemas.domain import ChecklistItem, Favorite, Place, Plan, PublicPlanSnapshot, ShareLink

PlanAdjustmentPreset = Literal[
    "change_style",
    "use_owned_items",
    "reduce_exposure",
    "increase_slimming",
    "simplify_makeup",
    "intensify_makeup",
    "switch_to_pants",
    "switch_to_skirt",
    "change_hair",
    "add_sweetness",
    "add_coolness",
    "cold_weather",
    "hot_weather",
    "avoid_taboo",
]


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


class PlanResponse(BaseModel):
    id: str
    title: str
    summary: str
    checklist: list[ChecklistItem]


class PlanGenerationRequest(BaseModel):
    context_id: str = Field(min_length=1, max_length=80)
    place_id: str | None = Field(default=None, min_length=1, max_length=120)
    place: Place | None = None
    use_fallback_on_failure: bool = True
    simulate_ai_failure: bool = False
    simulate_image_failure: bool = False

    @model_validator(mode="after")
    def require_place_reference(self) -> "PlanGenerationRequest":
        if self.place_id is None and self.place is None:
            raise ValueError("必须提供 place_id 或完整 place 信息")
        return self


class PlanGenerationRetryRequest(BaseModel):
    use_fallback_on_failure: bool = True
    simulate_ai_failure: bool | None = None
    simulate_image_failure: bool | None = None


class PlanGenerationTaskResponse(BaseModel):
    id: str
    status: str
    attempts: int
    plan: Plan | None = None
    fallback_used: bool = False
    warnings: list[str] = Field(default_factory=list)
    error: str | None = None


class PlanReferenceImageRegenerateRequest(BaseModel):
    simulate_image_failure: bool = False


class PlanReferenceImageRegenerateResponse(BaseModel):
    plan: Plan
    warnings: list[str] = Field(default_factory=list)


class PlanAdjustRequest(BaseModel):
    preset: PlanAdjustmentPreset | None = None
    instruction: str | None = Field(default=None, max_length=300)

    @model_validator(mode="after")
    def require_adjustment_input(self) -> "PlanAdjustRequest":
        if self.preset is None and not (self.instruction or "").strip():
            raise ValueError("必须提供预设调整或自然语言调整要求")
        return self


class PlanAdjustResponse(BaseModel):
    plan: Plan
    applied_summary: str
    adjustment_count: int
    taboo_hits: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class PlanChecklistExportResponse(BaseModel):
    plan_id: str
    filename: str
    text: str


class PlanShareCreateResponse(BaseModel):
    share_link: ShareLink


class PlanPublicShareResponse(BaseModel):
    token: str
    public_snapshot: PublicPlanSnapshot


class PlanListResponse(BaseModel):
    plans: list[Plan] = Field(default_factory=list)


class PlanDeleteResponse(BaseModel):
    deleted: bool
    plan_id: str


class PlanFavoriteResponse(BaseModel):
    favorite: Favorite
    plan: Plan


class PlanFavoriteDeleteResponse(BaseModel):
    deleted: bool
    plan_id: str


class FavoritePlanItem(BaseModel):
    favorite: Favorite
    plan: Plan


class FavoritePlanListResponse(BaseModel):
    items: list[FavoritePlanItem] = Field(default_factory=list)
