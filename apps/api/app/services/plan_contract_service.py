from datetime import UTC, datetime

from pydantic import ValidationError

from app.core.errors import AppError
from app.schemas.domain import (
    Checklist,
    ChecklistItem,
    HairPlan,
    MakeupPlan,
    OutfitPlan,
    PlanVariant,
    PosePlan,
    ShootingGuide,
)
from app.schemas.plan_contract import (
    AIPlanInputContext,
    PlaceAvailabilityContext,
    PlanContract,
    PlanFallbackText,
    PlanSafetyRules,
    RequiredPlanModules,
)

REQUIRED_MODULES = RequiredPlanModules(
    outfit=OutfitPlan,
    makeup=MakeupPlan,
    hair=HairPlan,
    poses=PosePlan,
    shooting_guide=ShootingGuide,
    checklist=Checklist,
)

FALLBACK_TEXT = PlanFallbackText(
    outfit="根据地点主色调选择干净耐看的基础搭配，并优先避开用户雷区。",
    makeup="使用自然、清透、适合现场光线的妆容方案。",
    hair="在当前发长和发色基础上做低成本整理，不建议不可逆改变。",
    pose="选择简单可执行的站姿或坐姿，避免过度摆拍。",
    shooting="优先使用自然光和稳定构图，减少路人及杂物干扰。",
    checklist="保留服装、妆容、发型、道具和出行检查清单。",
)

SAFETY_RULES = PlanSafetyRules()


def create_place_availability_context(context: AIPlanInputContext) -> PlaceAvailabilityContext:
    place = context.place
    return PlaceAvailabilityContext(
        indoor_outdoor=place.indoor_outdoor,
        lighting=place.lighting,
        photo_spots=place.photo_spots,
        opening_hours=place.opening_hours,
        best_photo_time=place.best_photo_time,
        crowd_level=place.crowd_level,
    )


def validate_plan_contract(data: dict) -> PlanContract:
    try:
        return PlanContract.model_validate(data)
    except ValidationError as exc:
        raise AppError(code="invalid_plan_contract", message="方案结构不符合稳定 Schema", status_code=422) from exc


def build_general_plan_template() -> PlanContract:
    outfit = OutfitPlan(
        top="基础上衣",
        bottom="利落下装",
        shoes="舒适且适合步行的鞋",
        bag="小体量随身包",
        accessories=["低调耳饰"],
        colors=["低饱和主色", "地点呼应色"],
        alternatives=["根据已有单品替换同色系基础款"],
        avoid_notes=["避开用户明确填写的穿搭雷区"],
        purchase_suggestions=["如缺少关键单品，仅建议购买基础款类型"],
    )
    makeup = MakeupPlan(style=FALLBACK_TEXT.makeup, steps=["轻薄底妆", "自然眉眼", "低饱和唇色"])
    hair = HairPlan(style=FALLBACK_TEXT.hair, change_suggestions=["保留当前发长和发色"], accessories=["小发夹"])
    pose = PosePlan(
        id="pose-template-1",
        camera_position="地点光线最稳定的一侧",
        action="自然站立或坐下，身体微微侧向镜头",
        hands_and_feet="一只手拿道具或整理头发，脚尖错开",
        expression="放松微笑或自然看向光源",
        gaze="看向镜头外侧或窗边光源",
        composition="人物放在三分线，背景保留地点识别信息",
    )
    guide = ShootingGuide(
        lens="1x 或 2x",
        orientation="竖构图",
        distance="1.5-2 米",
        angle="略低或平视",
        burst_advice="每个动作连拍 5-8 张",
        directing_tips=["先让被拍者自然走动，再捕捉停顿瞬间"],
        clutter_avoidance_tips=["避开路人密集区域", "让背景线条保持水平"],
    )
    variant = PlanVariant(
        id="variant-template-main",
        title="通用主推方案",
        style_summary="稳定、自然、适合大多数地点的兜底方案。",
        outfit=outfit,
        makeup=makeup,
        hair=hair,
        poses=[pose],
        shooting_guide=guide,
    )
    alternatives = [
        variant.model_copy(update={"id": "variant-template-alt-1", "title": "更松弛的备选方案"}),
        variant.model_copy(update={"id": "variant-template-alt-2", "title": "更高级的备选方案"}),
    ]
    checklist = Checklist(
        items=[
            ChecklistItem(id="check-clothes", label="确认主搭配服装", category="clothes"),
            ChecklistItem(id="check-makeup", label="带好补妆用品", category="makeup"),
            ChecklistItem(id="check-hair", label="准备发夹或定型工具", category="hair"),
            ChecklistItem(id="check-props", label="准备可自然入镜的小道具", category="props"),
            ChecklistItem(id="check-trip", label="出发前确认营业时间和天气", category="pre_trip"),
        ]
    )
    return PlanContract(
        title="通用出片方案模板",
        summary=f"{FALLBACK_TEXT.outfit}{FALLBACK_TEXT.shooting}",
        main_variant=variant,
        alternative_variants=alternatives,
        checklist=checklist,
    )


def build_ai_plan_input_context(
    *,
    user_profile,
    place,
    wardrobe_items,
    photo_goal,
) -> AIPlanInputContext:
    context = AIPlanInputContext(
        user_profile=user_profile,
        place=place,
        wardrobe_items=wardrobe_items,
        photo_goal=photo_goal,
        outfit_avoids=user_profile.outfit_avoids,
        exposure_preference=user_profile.exposure_preference,
        region_season=user_profile.region_season,
        place_availability=PlaceAvailabilityContext(
            indoor_outdoor=place.indoor_outdoor,
            lighting=place.lighting,
            photo_spots=place.photo_spots,
            opening_hours=place.opening_hours,
            best_photo_time=place.best_photo_time,
            crowd_level=place.crowd_level,
        ),
    )
    _ = datetime.now(UTC)
    return context


def get_plan_schema() -> dict:
    return PlanContract.model_json_schema()


def get_plan_rules() -> dict:
    return {
        "required_modules": list(RequiredPlanModules.model_fields.keys()),
        "fallback_text": FALLBACK_TEXT.model_dump(),
        "safety_rules": SAFETY_RULES.model_dump(),
    }
