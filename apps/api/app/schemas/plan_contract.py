from pydantic import BaseModel, Field, model_validator

from app.schemas.domain import (
    Checklist,
    HairPlan,
    MakeupPlan,
    OutfitPlan,
    PhotoGoal,
    Place,
    PlanVariant,
    PosePlan,
    SessionWardrobeItem,
    ShootingGuide,
    UserProfile,
)


class PlanContract(BaseModel):
    title: str = Field(min_length=1)
    summary: str = Field(min_length=1)
    main_variant: PlanVariant
    alternative_variants: list[PlanVariant] = Field(min_length=2, max_length=3)
    checklist: Checklist

    @model_validator(mode="after")
    def validate_required_plan_sections(self) -> "PlanContract":
        if not self.main_variant.poses:
            raise ValueError("主推方案必须包含至少一个姿势建议")
        if not self.checklist.items:
            raise ValueError("方案必须包含准备清单")
        return self


class PlaceAvailabilityContext(BaseModel):
    indoor_outdoor: str | None = None
    lighting: str | None = None
    photo_spots: list[str] = Field(default_factory=list)
    opening_hours: str | None = None
    best_photo_time: str | None = None
    crowd_level: str | None = None


class AIPlanInputContext(BaseModel):
    user_profile: UserProfile
    place: Place
    wardrobe_items: list[SessionWardrobeItem] = Field(default_factory=list)
    photo_goal: PhotoGoal
    outfit_avoids: list[str] = Field(default_factory=list)
    exposure_preference: str
    region_season: str
    place_availability: PlaceAvailabilityContext


class RequiredPlanModules(BaseModel):
    outfit: type[OutfitPlan]
    makeup: type[MakeupPlan]
    hair: type[HairPlan]
    poses: type[PosePlan]
    shooting_guide: type[ShootingGuide]
    checklist: type[Checklist]

    model_config = {"arbitrary_types_allowed": True}


class PlanFallbackText(BaseModel):
    outfit: str
    makeup: str
    hair: str
    pose: str
    shooting: str
    checklist: str


class PlanSafetyRules(BaseModel):
    disallow_over_exposure_or_vulgarity: bool = True
    disallow_medical_advice: bool = True
    disallow_cosmetic_surgery_advice: bool = True
    disallow_body_modification_advice: bool = True
    avoid_user_outfit_taboo: bool = True
