from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, get_current_user
from app.core.responses import ApiResponse, ok
from app.schemas.wardrobe import (
    SessionWardrobePayload,
    SessionWardrobeResponse,
    WardrobeCatalogResponse,
)
from app.services.wardrobe_service import (
    get_session_wardrobe,
    get_wardrobe_catalog,
    save_session_wardrobe,
)

router = APIRouter()


@router.get("/catalog", response_model=ApiResponse[WardrobeCatalogResponse])
def read_wardrobe_catalog(current_user: CurrentUser = Depends(get_current_user)) -> ApiResponse[WardrobeCatalogResponse]:
    _ = current_user
    return ok(get_wardrobe_catalog())


@router.put("/sessions", response_model=ApiResponse[SessionWardrobeResponse])
def save_my_session_wardrobe(
    payload: SessionWardrobePayload,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[SessionWardrobeResponse]:
    return ok(save_session_wardrobe(current_user.id, payload))


@router.get("/sessions/{context_id}", response_model=ApiResponse[SessionWardrobeResponse])
def read_my_session_wardrobe(
    context_id: str,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[SessionWardrobeResponse]:
    return ok(get_session_wardrobe(current_user.id, context_id))
