from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, get_current_user
from app.core.responses import ApiResponse, ok
from app.schemas.domain import UserProfile
from app.schemas.profile import ProfileCompletionResponse, UserProfilePayload
from app.services.profile_service import (
    delete_profile,
    get_profile,
    get_profile_completion,
    upsert_profile,
)

router = APIRouter()


@router.get("/me", response_model=ApiResponse[UserProfile])
def read_my_profile(current_user: CurrentUser = Depends(get_current_user)) -> ApiResponse[UserProfile]:
    return ok(get_profile(current_user.id))


@router.put("/me", response_model=ApiResponse[UserProfile])
def save_my_profile(
    payload: UserProfilePayload,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[UserProfile]:
    return ok(upsert_profile(current_user.id, payload))


@router.delete("/me", response_model=ApiResponse[dict[str, bool]])
def remove_my_profile(current_user: CurrentUser = Depends(get_current_user)) -> ApiResponse[dict[str, bool]]:
    delete_profile(current_user.id)
    return ok({"deleted": True})


@router.get("/me/completion", response_model=ApiResponse[ProfileCompletionResponse])
def read_my_profile_completion(
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[ProfileCompletionResponse]:
    return ok(get_profile_completion(current_user.id))
