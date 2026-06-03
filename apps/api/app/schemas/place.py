from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.domain import IndoorOutdoor, Place


class PlaceSearchResponse(BaseModel):
    query: str
    candidates: list[Place] = Field(default_factory=list)
    fallback_templates: list[Place] = Field(default_factory=list)


class ManualPlaceRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    address: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, max_length=60)
    image_url: str | None = Field(default=None, max_length=300)
    decoration_style: str | None = Field(default=None, max_length=80)
    dominant_colors: list[str] = Field(default_factory=list, max_length=8)
    lighting: str | None = Field(default=None, max_length=80)
    indoor_outdoor: IndoorOutdoor | None = None
    photo_spots: list[str] = Field(default_factory=list, max_length=8)
    opening_hours: str | None = Field(default=None, max_length=80)


PlaceFallbackReason = Literal["no_result", "provider_failed", "manual_continue"]


class PlaceFallbackRequest(ManualPlaceRequest):
    reason: PlaceFallbackReason
