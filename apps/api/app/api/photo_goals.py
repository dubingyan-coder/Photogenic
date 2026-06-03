from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, get_current_user
from app.core.responses import ApiResponse, ok
from app.schemas.photo_goal import (
    PhotoGoalPresetResponse,
    SessionPhotoGoalPayload,
    SessionPhotoGoalResponse,
)
from app.services.photo_goal_service import (
    get_photo_goal_presets,
    get_session_photo_goal,
    save_session_photo_goal,
)

router = APIRouter()


@router.get("/presets", response_model=ApiResponse[PhotoGoalPresetResponse])
def read_photo_goal_presets(
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[PhotoGoalPresetResponse]:
    _ = current_user
    return ok(get_photo_goal_presets())


@router.put("/sessions", response_model=ApiResponse[SessionPhotoGoalResponse])
def save_my_session_photo_goal(
    payload: SessionPhotoGoalPayload,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[SessionPhotoGoalResponse]:
    return ok(save_session_photo_goal(current_user.id, payload))


@router.get("/sessions/{context_id}", response_model=ApiResponse[SessionPhotoGoalResponse])
def read_my_session_photo_goal(
    context_id: str,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[SessionPhotoGoalResponse]:
    return ok(get_session_photo_goal(current_user.id, context_id))
