from fastapi import APIRouter, Depends, Query

from app.core.auth import CurrentUser, get_current_user
from app.core.errors import AppError
from app.core.responses import ApiResponse, ok
from app.schemas.domain import Place
from app.schemas.place import ManualPlaceRequest, PlaceSearchResponse
from app.services.place_service import (
    create_manual_place,
    get_place,
    list_fallback_templates,
    search_places,
)

router = APIRouter()


@router.get("/search", response_model=ApiResponse[PlaceSearchResponse])
def search_place_candidates(
    query: str = Query(min_length=1, max_length=120),
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[PlaceSearchResponse]:
    _ = current_user
    return ok(search_places(query))


@router.get("/templates", response_model=ApiResponse[list[Place]])
def read_place_templates(current_user: CurrentUser = Depends(get_current_user)) -> ApiResponse[list[Place]]:
    _ = current_user
    return ok(list_fallback_templates())


@router.get("/{place_id}", response_model=ApiResponse[Place])
def read_place_detail(
    place_id: str,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[Place]:
    _ = current_user
    place = get_place(place_id)
    if place is None:
        raise AppError(code="place_not_found", message="未找到该地点，请重新输入或手动补充", status_code=404)
    return ok(place)


@router.post("/manual", response_model=ApiResponse[Place])
def create_manual_place_detail(
    payload: ManualPlaceRequest,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[Place]:
    _ = current_user
    return ok(create_manual_place(payload))
