from datetime import UTC, datetime
from uuid import uuid4

from app.core.errors import AppError
from app.schemas.domain import UserProfile
from app.schemas.profile import ProfileCompletionResponse, UserProfilePayload

_profiles_by_user_id: dict[str, UserProfile] = {}

REQUIRED_PROFILE_FIELDS = [
    "expression",
    "age_range",
    "height",
    "body_type",
    "skin_tone",
    "face_shape",
    "hair_length",
    "hair_color",
    "daily_style",
    "exposure_preference",
    "makeup_skill",
    "region_season",
]


def _now() -> datetime:
    return datetime.now(UTC)


def _missing_fields(profile: UserProfile | None) -> list[str]:
    if profile is None:
        return REQUIRED_PROFILE_FIELDS.copy()

    missing: list[str] = []
    for field_name in REQUIRED_PROFILE_FIELDS:
        value = getattr(profile, field_name)
        if isinstance(value, list):
            if len(value) == 0:
                missing.append(field_name)
        elif not str(value).strip():
            missing.append(field_name)
    return missing


def get_profile_completion(user_id: str) -> ProfileCompletionResponse:
    profile = _profiles_by_user_id.get(user_id)
    missing = _missing_fields(profile)
    completed = len(REQUIRED_PROFILE_FIELDS) - len(missing)
    return ProfileCompletionResponse(
        required_total=len(REQUIRED_PROFILE_FIELDS),
        completed_total=completed,
        completion_rate=round(completed / len(REQUIRED_PROFILE_FIELDS), 4),
        missing_fields=missing,
        can_generate_plan=len(missing) == 0 and bool(profile and profile.privacy_consent),
        updated_at=profile.updated_at if profile else None,
    )


def get_profile(user_id: str) -> UserProfile:
    profile = _profiles_by_user_id.get(user_id)
    if profile is None:
        raise AppError(code="profile_not_found", message="尚未创建个人档案", status_code=404)
    return profile


def upsert_profile(user_id: str, payload: UserProfilePayload) -> UserProfile:
    if not payload.privacy_consent:
        raise AppError(code="privacy_consent_required", message="保存个人档案前需要先同意隐私授权", status_code=422)

    existing = _profiles_by_user_id.get(user_id)
    now = _now()
    profile = UserProfile(
        id=existing.id if existing else f"profile-{uuid4()}",
        user_id=user_id,
        created_at=existing.created_at if existing else now,
        updated_at=now,
        **payload.model_dump(),
    )
    _profiles_by_user_id[user_id] = profile
    return profile


def delete_profile(user_id: str) -> None:
    if user_id not in _profiles_by_user_id:
        raise AppError(code="profile_not_found", message="尚未创建个人档案", status_code=404)
    _profiles_by_user_id.pop(user_id, None)


def reset_profile_state() -> None:
    _profiles_by_user_id.clear()
