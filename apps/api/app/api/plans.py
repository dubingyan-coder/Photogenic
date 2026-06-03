from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, get_current_user
from app.core.responses import ApiResponse, ok
from app.schemas.domain import Plan
from app.schemas.plan import (
    FavoritePlanListResponse,
    PlanAdjustRequest,
    PlanAdjustResponse,
    PlanChecklistExportResponse,
    PlanDeleteResponse,
    PlanFavoriteDeleteResponse,
    PlanFavoriteResponse,
    PlanGenerateRequest,
    PlanGenerationRequest,
    PlanGenerationRetryRequest,
    PlanGenerationTaskResponse,
    PlanListResponse,
    PlanPublicShareResponse,
    PlanReferenceImageRegenerateRequest,
    PlanReferenceImageRegenerateResponse,
    PlanResponse,
    PlanShareCreateResponse,
)
from app.services.plan_service import (
    adjust_plan,
    create_plan_generation_task,
    create_plan_share_link,
    delete_plan_history,
    export_plan_checklist,
    favorite_plan,
    generate_mock_plan,
    get_plan,
    get_plan_generation_task,
    get_public_plan_share,
    list_favorite_plans,
    list_user_plans,
    regenerate_plan_reference_images,
    retry_plan_generation_task,
    unfavorite_plan,
)

router = APIRouter()
CURRENT_USER = Depends(get_current_user)


@router.post("/generate", response_model=ApiResponse[PlanResponse])
def generate_plan(payload: PlanGenerateRequest) -> ApiResponse[PlanResponse]:
    return ok(generate_mock_plan(payload))


@router.post("/generation-tasks", response_model=ApiResponse[PlanGenerationTaskResponse])
def create_generation_task(
    payload: PlanGenerationRequest,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanGenerationTaskResponse]:
    return ok(create_plan_generation_task(current_user.id, payload))


@router.get("/generation-tasks/{task_id}", response_model=ApiResponse[PlanGenerationTaskResponse])
def read_generation_task(
    task_id: str,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanGenerationTaskResponse]:
    return ok(get_plan_generation_task(current_user.id, task_id))


@router.post(
    "/generation-tasks/{task_id}/retry",
    response_model=ApiResponse[PlanGenerationTaskResponse],
)
def retry_generation_task(
    task_id: str,
    payload: PlanGenerationRetryRequest | None = None,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanGenerationTaskResponse]:
    return ok(retry_plan_generation_task(current_user.id, task_id, payload))


@router.get("", response_model=ApiResponse[PlanListResponse])
def list_history_plans(
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanListResponse]:
    return ok(list_user_plans(current_user.id))


@router.get("/favorites", response_model=ApiResponse[FavoritePlanListResponse])
def read_favorite_plans(
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[FavoritePlanListResponse]:
    return ok(list_favorite_plans(current_user.id))


@router.get("/share-links/{token}", response_model=ApiResponse[PlanPublicShareResponse])
def read_public_share(token: str) -> ApiResponse[PlanPublicShareResponse]:
    return ok(get_public_plan_share(token))


@router.get("/{plan_id}", response_model=ApiResponse[Plan])
def read_plan(
    plan_id: str,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[Plan]:
    return ok(get_plan(current_user.id, plan_id))


@router.delete("/{plan_id}", response_model=ApiResponse[PlanDeleteResponse])
def delete_history_plan(
    plan_id: str,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanDeleteResponse]:
    return ok(delete_plan_history(current_user.id, plan_id))


@router.post("/{plan_id}/adjust", response_model=ApiResponse[PlanAdjustResponse])
def adjust_existing_plan(
    plan_id: str,
    payload: PlanAdjustRequest,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanAdjustResponse]:
    return ok(adjust_plan(current_user.id, plan_id, payload))


@router.post("/{plan_id}/favorite", response_model=ApiResponse[PlanFavoriteResponse])
def create_favorite_plan(
    plan_id: str,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanFavoriteResponse]:
    return ok(favorite_plan(current_user.id, plan_id))


@router.delete("/{plan_id}/favorite", response_model=ApiResponse[PlanFavoriteDeleteResponse])
def delete_favorite_plan(
    plan_id: str,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanFavoriteDeleteResponse]:
    return ok(unfavorite_plan(current_user.id, plan_id))


@router.post("/{plan_id}/checklist/export", response_model=ApiResponse[PlanChecklistExportResponse])
def export_checklist(
    plan_id: str,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanChecklistExportResponse]:
    return ok(export_plan_checklist(current_user.id, plan_id))


@router.post("/{plan_id}/share-links", response_model=ApiResponse[PlanShareCreateResponse])
def create_share_link(
    plan_id: str,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanShareCreateResponse]:
    return ok(create_plan_share_link(current_user.id, plan_id))


@router.post(
    "/{plan_id}/reference-images/regenerate",
    response_model=ApiResponse[PlanReferenceImageRegenerateResponse],
)
def regenerate_reference_images(
    plan_id: str,
    payload: PlanReferenceImageRegenerateRequest,
    current_user: CurrentUser = CURRENT_USER,
) -> ApiResponse[PlanReferenceImageRegenerateResponse]:
    return ok(regenerate_plan_reference_images(current_user.id, plan_id, payload))
