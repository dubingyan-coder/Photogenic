from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, HttpUrl

LoginMethod = Literal["phone", "email"]
AccountStatus = Literal["active", "disabled"]
PlaceSourceType = Literal["poi", "place_image", "user_upload", "template"]
IndoorOutdoor = Literal["indoor", "outdoor", "mixed"]
WardrobeCategory = Literal["top", "bottom", "shoes", "bag", "accessory", "outerwear", "custom"]
ChecklistCategory = Literal[
    "clothes",
    "shoes_bags_accessories",
    "makeup",
    "hair",
    "props",
    "booking",
    "pre_trip",
]
AnalyticsEventName = Literal[
    "page_view",
    "button_click",
    "login_success",
    "login_failure",
    "verification_code_requested",
    "profile_started",
    "profile_completed",
    "place_input",
    "place_resolved",
    "place_failed",
    "wardrobe_completed",
    "photo_goal_completed",
    "plan_generation_started",
    "plan_generation_succeeded",
    "plan_generation_failed",
    "plan_viewed",
    "plan_adjusted",
    "plan_satisfaction_submitted",
    "plan_favorited",
    "checklist_exported",
    "share_link_created",
    "share_link_opened",
]


class User(BaseModel):
    id: str
    login_methods: list[LoginMethod]
    phone: str | None = None
    email: str | None = None
    status: AccountStatus = "active"
    created_at: datetime
    updated_at: datetime


class UserProfile(BaseModel):
    id: str
    user_id: str
    expression: str
    age_range: str
    height: str
    body_type: str
    skin_tone: str
    face_shape: str
    hair_length: str
    hair_color: str
    daily_style: list[str] = Field(default_factory=list)
    exposure_preference: str
    makeup_skill: str
    outfit_avoids: list[str] = Field(default_factory=list)
    region_season: str
    privacy_consent: bool
    created_at: datetime
    updated_at: datetime


class PlaceSource(BaseModel):
    type: PlaceSourceType
    provider: str
    source_id: str | None = None
    source_url: HttpUrl | None = None
    retrieved_at: datetime


class PlaceImage(BaseModel):
    id: str
    url: HttpUrl | str
    alt: str
    source: PlaceSource


class Place(BaseModel):
    id: str
    name: str
    address: str | None = None
    opening_hours: str | None = None
    city: str | None = None
    images: list[PlaceImage] = Field(default_factory=list)
    decoration_style: str | None = None
    dominant_colors: list[str] = Field(default_factory=list)
    lighting: str | None = None
    indoor_outdoor: IndoorOutdoor | None = None
    photo_spots: list[str] = Field(default_factory=list)
    review_summary: str | None = None
    best_photo_time: str | None = None
    average_spend: str | None = None
    crowd_level: str | None = None
    style_summary: str | None = None
    sources: list[PlaceSource] = Field(default_factory=list)


class PhotoGoal(BaseModel):
    presets: list[str] = Field(default_factory=list)
    custom_text: str | None = None


class SessionWardrobeItem(BaseModel):
    id: str
    category: WardrobeCategory
    name: str
    color: str | None = None
    is_custom: bool = False


class TutorialCard(BaseModel):
    id: str
    title: str
    cover_url: HttpUrl | str
    platform: str
    creator_name: str
    url: HttpUrl


class OutfitPlan(BaseModel):
    top: str
    bottom: str
    shoes: str
    bag: str
    accessories: list[str] = Field(default_factory=list)
    colors: list[str] = Field(default_factory=list)
    alternatives: list[str] = Field(default_factory=list)
    avoid_notes: list[str] = Field(default_factory=list)
    purchase_suggestions: list[str] = Field(default_factory=list)
    reference_image_url: HttpUrl | str | None = None


class MakeupPlan(BaseModel):
    style: str
    steps: list[str] = Field(default_factory=list)
    reference_image_url: HttpUrl | str | None = None
    tutorials: list[TutorialCard] = Field(default_factory=list)


class HairPlan(BaseModel):
    style: str
    change_suggestions: list[str] = Field(default_factory=list)
    accessories: list[str] = Field(default_factory=list)
    reference_image_url: HttpUrl | str | None = None
    tutorials: list[TutorialCard] = Field(default_factory=list)


class PosePlan(BaseModel):
    id: str
    camera_position: str
    action: str
    hands_and_feet: str
    expression: str
    gaze: str
    composition: str
    reference_image_url: HttpUrl | str | None = None


class ShootingGuide(BaseModel):
    lens: str
    orientation: str
    distance: str
    angle: str
    burst_advice: str
    directing_tips: list[str] = Field(default_factory=list)
    clutter_avoidance_tips: list[str] = Field(default_factory=list)


class ChecklistItem(BaseModel):
    id: str
    label: str
    category: ChecklistCategory
    checked: bool = False


class Checklist(BaseModel):
    items: list[ChecklistItem] = Field(default_factory=list)


class PlanVariant(BaseModel):
    id: str
    title: str
    style_summary: str
    outfit: OutfitPlan
    makeup: MakeupPlan
    hair: HairPlan
    poses: list[PosePlan]
    shooting_guide: ShootingGuide


class Plan(BaseModel):
    id: str
    user_id: str
    title: str
    place: Place
    photo_goal: PhotoGoal
    wardrobe_items: list[SessionWardrobeItem] = Field(default_factory=list)
    summary: str
    main_variant: PlanVariant
    alternative_variants: list[PlanVariant] = Field(default_factory=list)
    checklist: Checklist
    version: int = 1
    created_at: datetime
    updated_at: datetime


class Favorite(BaseModel):
    id: str
    user_id: str
    plan_id: str
    created_at: datetime


class PublicPlanSnapshot(BaseModel):
    id: str
    title: str
    place: Place
    photo_goal: PhotoGoal
    wardrobe_items: list[SessionWardrobeItem] = Field(default_factory=list)
    summary: str
    main_variant: PlanVariant
    alternative_variants: list[PlanVariant] = Field(default_factory=list)
    checklist: Checklist
    version: int
    created_at: datetime
    updated_at: datetime


class ShareLink(BaseModel):
    id: str
    plan_id: str
    token: str
    public_snapshot: PublicPlanSnapshot
    created_at: datetime
    expires_at: datetime | None = None


class AnalyticsEvent(BaseModel):
    id: str
    user_id: str | None = None
    name: AnalyticsEventName
    properties: dict[str, str | int | float | bool | None] = Field(default_factory=dict)
    occurred_at: datetime
