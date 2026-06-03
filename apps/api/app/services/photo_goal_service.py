from app.core.errors import AppError
from app.schemas.domain import PhotoGoal
from app.schemas.photo_goal import (
    PhotoGoalPreset,
    PhotoGoalPresetResponse,
    SessionPhotoGoalPayload,
    SessionPhotoGoalResponse,
)

PHOTO_GOAL_PRESETS = [
    PhotoGoalPreset(id="slim", label="显瘦", description="通过线条、角度和构图让整体更轻盈"),
    PhotoGoalPreset(id="sweet", label="甜美", description="柔和色彩、亲和表情和轻盈动作"),
    PhotoGoalPreset(id="cool_clean", label="清冷", description="低饱和配色、克制表情和留白构图"),
    PhotoGoalPreset(id="premium", label="高级", description="简洁单品、稳定构图和清晰质感"),
    PhotoGoalPreset(id="relaxed", label="松弛", description="自然动作、低压力表情和生活感场景"),
    PhotoGoalPreset(id="atmospheric", label="氛围感", description="强化光线、色调和场景情绪"),
    PhotoGoalPreset(id="daily", label="自然日常", description="像真实出行记录一样自然耐看"),
    PhotoGoalPreset(id="blogger", label="博主感", description="更完整的机位、姿势和社媒表达"),
    PhotoGoalPreset(id="sweet_cool", label="甜酷", description="甜感细节叠加利落轮廓"),
    PhotoGoalPreset(id="retro", label="复古", description="复古配色、胶片感和经典动作"),
    PhotoGoalPreset(id="girlish", label="少女感", description="轻盈、明亮、活泼的照片气质"),
    PhotoGoalPreset(id="mature", label="成熟感", description="更稳重的妆发、姿态和配色"),
]

_photo_goals_by_user_and_context: dict[tuple[str, str], SessionPhotoGoalResponse] = {}


def get_photo_goal_presets() -> PhotoGoalPresetResponse:
    return PhotoGoalPresetResponse(presets=PHOTO_GOAL_PRESETS)


def save_session_photo_goal(user_id: str, payload: SessionPhotoGoalPayload) -> SessionPhotoGoalResponse:
    allowed_ids = {preset.id for preset in PHOTO_GOAL_PRESETS}
    invalid_presets = [preset for preset in payload.presets if preset not in allowed_ids]
    if invalid_presets:
        raise AppError(code="invalid_photo_goal", message="包含不支持的拍照目标预设", status_code=422)
    if not payload.presets and not (payload.custom_text or "").strip():
        raise AppError(code="photo_goal_required", message="请至少选择一个拍照目标或填写补充说明", status_code=422)

    response = SessionPhotoGoalResponse(
        context_id=payload.context_id,
        goal=PhotoGoal(presets=payload.presets, custom_text=payload.custom_text),
    )
    _photo_goals_by_user_and_context[(user_id, payload.context_id)] = response
    return response


def get_session_photo_goal(user_id: str, context_id: str) -> SessionPhotoGoalResponse:
    response = _photo_goals_by_user_and_context.get((user_id, context_id))
    if response is None:
        raise AppError(code="photo_goal_not_found", message="尚未保存本次拍照目标", status_code=404)
    return response


def reset_photo_goal_state() -> None:
    _photo_goals_by_user_and_context.clear()
