from pydantic import BaseModel, Field

from app.schemas.domain import SessionWardrobeItem, WardrobeCategory


class WardrobeOption(BaseModel):
    id: str
    category: WardrobeCategory
    name: str
    colors: list[str] = Field(default_factory=list)


class WardrobeCatalogResponse(BaseModel):
    categories: dict[WardrobeCategory, list[WardrobeOption]]
    colors: list[str]


class SessionWardrobePayload(BaseModel):
    context_id: str = Field(min_length=1, max_length=80)
    items: list[SessionWardrobeItem] = Field(default_factory=list, max_length=40)
    skipped: bool = False


class SessionWardrobeResponse(BaseModel):
    context_id: str
    items: list[SessionWardrobeItem]
    skipped: bool
