from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import uuid4

from app.core.errors import AppError
from app.schemas.domain import (
    Checklist,
    ChecklistItem,
    Favorite,
    HairPlan,
    MakeupPlan,
    OutfitPlan,
    PhotoGoal,
    Plan,
    PlanVariant,
    PosePlan,
    PublicPlanSnapshot,
    SessionWardrobeItem,
    ShareLink,
    ShootingGuide,
)
from app.schemas.plan import (
    FavoritePlanItem,
    FavoritePlanListResponse,
    PlanAdjustmentPreset,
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
from app.services.photo_goal_service import get_session_photo_goal
from app.services.place_service import get_place
from app.services.plan_contract_service import (
    build_ai_plan_input_context,
    build_general_plan_template,
    validate_plan_contract,
)
from app.services.profile_service import get_profile
from app.services.task_service import create_task, get_task, retry_task, update_task_status
from app.services.visual_reference_service import enrich_plan_visual_references
from app.services.wardrobe_service import get_session_wardrobe

PLAN_GENERATION_KIND = "plan_generation"

_plans_by_id: dict[str, Plan] = {}
_plan_tasks_by_id: dict[str, "PlanTaskState"] = {}
_plan_adjustments_by_plan_id: dict[str, list["PlanAdjustmentRecord"]] = {}
_share_links_by_token: dict[str, ShareLink] = {}
_favorites_by_user_plan: dict[tuple[str, str], Favorite] = {}


@dataclass
class PlanTaskState:
    user_id: str
    request: PlanGenerationRequest
    plan_id: str | None = None
    fallback_used: bool = False
    warnings: list[str] | None = None


@dataclass
class PlanAdjustmentRecord:
    before: Plan
    after: Plan
    reason: str
    created_at: datetime


class MockAIPlanGenerationError(Exception):
    pass


ADJUSTMENT_LABELS: dict[PlanAdjustmentPreset, str] = {
    "change_style": "换风格",
    "use_owned_items": "用已有单品",
    "reduce_exposure": "减少露肤",
    "increase_slimming": "增加显瘦",
    "simplify_makeup": "简化妆容",
    "intensify_makeup": "加强妆容",
    "switch_to_pants": "换成裤装",
    "switch_to_skirt": "换成裙装",
    "change_hair": "换发型",
    "add_sweetness": "增加甜感",
    "add_coolness": "增加酷感",
    "cold_weather": "适合冷天",
    "hot_weather": "适合热天",
    "avoid_taboo": "一键替换雷区",
}


def generate_mock_plan(payload: PlanGenerateRequest) -> PlanResponse:
    place_name = payload.place.name
    return PlanResponse(
        id="mock-plan-001",
        title=f"{place_name} 出片方案",
        summary="这是 MVP 阶段的 mock 方案。后续会接入规则模板和 AI 生成服务。",
        checklist=[
            ChecklistItem(id="clothes", label="确认主搭配服装", category="clothes"),
            ChecklistItem(id="makeup", label="准备妆容用品", category="makeup"),
            ChecklistItem(id="props", label="准备拍摄道具", category="props"),
        ],
    )


def _now() -> datetime:
    return datetime.now(UTC)


def _pick_item(items: list[SessionWardrobeItem], category: str, fallback: str) -> str:
    for item in items:
        if item.category == category:
            return f"{item.color or ''}{item.name}".strip()
    for item in items:
        if item.category == "custom" and fallback == "小体量随身包":
            return f"{item.color or ''}{item.name}".strip()
    return fallback


def _goal_text(goal: PhotoGoal) -> str:
    parts = [*goal.presets]
    if goal.custom_text:
        parts.append(goal.custom_text)
    return "、".join(parts) if parts else "自然耐看"


def _build_outfit(
    context,
    wardrobe_items: list[SessionWardrobeItem],
) -> OutfitPlan:
    place = context.place
    colors = place.dominant_colors[:2] or ["低饱和主色", "干净辅助色"]
    avoids = context.outfit_avoids or ["用户明确填写的穿搭雷区"]
    return OutfitPlan(
        top=_pick_item(wardrobe_items, "top", "低饱和上衣"),
        bottom=_pick_item(wardrobe_items, "bottom", "利落直筒下装"),
        shoes=_pick_item(wardrobe_items, "shoes", "适合步行的干净鞋款"),
        bag=_pick_item(wardrobe_items, "bag", "小体量随身包"),
        accessories=[
            _pick_item(wardrobe_items, "accessory", "低调耳饰"),
            "与地点主色调呼应的小配饰",
        ],
        colors=colors,
        alternatives=[
            "优先使用本次已选单品中的同色系基础款替换",
            f"如果缺少关键单品，补充 {colors[0]} 或中性色基础款即可",
        ],
        avoid_notes=[f"避开：{item}" for item in avoids],
        purchase_suggestions=["只建议补齐基础单品类型，预算控制在可复用范围内"],
    )


def _build_makeup(context, title_suffix: str = "") -> MakeupPlan:
    light = context.place.lighting or "自然光"
    skill = context.user_profile.makeup_skill
    return MakeupPlan(
        style=f"{light}下清透耐看的{title_suffix}妆容，适合{skill}完成",
        steps=[
            "底妆保持轻薄，重点遮瑕但保留皮肤质感",
            "眼妆用低饱和大地色或细闪提亮卧蚕",
            "唇颊选择与地点主色调协调的柔和色",
        ],
    )


def _build_hair(context, title_suffix: str = "") -> HairPlan:
    profile = context.user_profile
    return HairPlan(
        style=f"基于{profile.hair_length}和{profile.hair_color}的{title_suffix}轻整理发型",
        change_suggestions=[
            "不做不可逆改变，出发前用卷度或发根蓬松调整轮廓",
            "靠近窗边或室外拍摄时保留一侧碎发，增加自然感",
        ],
        accessories=["小发夹", "细发圈"],
    )


def _build_poses(context) -> list[PosePlan]:
    spots = context.place.photo_spots or ["光线稳定的位置", "地点标识清晰的位置"]
    poses: list[PosePlan] = []
    for index, spot in enumerate(spots[:3], start=1):
        poses.append(
            PosePlan(
                id=f"pose-{index}",
                camera_position=spot,
                action="身体微侧，先自然走近再停住，让动作像被捕捉到的一瞬间",
                hands_and_feet="一只手拿包或饮品，另一只手整理头发；双脚前后错开",
                expression="放松微笑或轻微抿唇，不需要夸张表情",
                gaze="看向镜头旁边、窗边光源或同伴手势方向",
                composition="人物放在三分线，背景保留地点门头、窗景或展厅线条",
            )
        )
    return poses


def _build_shooting_guide(context) -> ShootingGuide:
    indoor_outdoor = context.place.indoor_outdoor or "mixed"
    lens = "2x 人像视角" if indoor_outdoor in {"indoor", "mixed"} else "1x 环境人像"
    return ShootingGuide(
        lens=lens,
        orientation="竖构图优先，补一组横构图记录环境",
        distance="1.5-2.5 米，保证人物全身和地点信息都在画面内",
        angle="平视或略低机位，避免过高俯拍压缩比例",
        burst_advice="每个动作连拍 5-8 张，再从表情最自然的一张里选",
        directing_tips=[
            "先给一个简单动作，再提醒对方慢一点移动",
            "用倒数和轻声提示帮助被拍者放松表情",
        ],
        clutter_avoidance_tips=[
            "避开垃圾桶、消防设施和高饱和广告牌",
            "人多时贴近墙面或窗边拍半身，减少路人入镜",
        ],
    )


def _variant(
    *,
    variant_id: str,
    title: str,
    style_summary: str,
    context,
    wardrobe_items: list[SessionWardrobeItem],
    makeup_suffix: str = "",
    hair_suffix: str = "",
) -> PlanVariant:
    return PlanVariant(
        id=variant_id,
        title=title,
        style_summary=style_summary,
        outfit=_build_outfit(context, wardrobe_items),
        makeup=_build_makeup(context, makeup_suffix),
        hair=_build_hair(context, hair_suffix),
        poses=_build_poses(context),
        shooting_guide=_build_shooting_guide(context),
    )


def _build_checklist(context, wardrobe_items: list[SessionWardrobeItem]) -> Checklist:
    selected_names = "、".join(item.name for item in wardrobe_items[:4]) or "主搭配服装"
    opening_hours = context.place.opening_hours or "出发前再次确认营业时间"
    return Checklist(
        items=[
            ChecklistItem(
                id="check-clothes",
                label=f"确认服装：{selected_names}",
                category="clothes",
            ),
            ChecklistItem(
                id="check-accessories",
                label="带好鞋包、配饰和可替换小件",
                category="shoes_bags_accessories",
            ),
            ChecklistItem(
                id="check-makeup",
                label="带补妆用品：粉饼、唇膏、小镜子",
                category="makeup",
            ),
            ChecklistItem(id="check-hair", label="准备发夹、梳子或轻便定型工具", category="hair"),
            ChecklistItem(
                id="check-props",
                label="准备可自然入镜的饮品、票根或小道具",
                category="props",
            ),
            ChecklistItem(
                id="check-booking",
                label=f"确认预约、排队和营业信息：{opening_hours}",
                category="booking",
            ),
            ChecklistItem(
                id="check-trip",
                label="出发前检查天气、电量、纸巾和备用口红",
                category="pre_trip",
            ),
        ]
    )


def _build_rule_based_contract(context, wardrobe_items: list[SessionWardrobeItem]):
    place = context.place
    goal = _goal_text(context.photo_goal)
    main = _variant(
        variant_id="variant-main",
        title="主推完整方案",
        style_summary=(
            f"围绕{place.name}的"
            f"{place.style_summary or place.decoration_style or '地点氛围'}，"
            f"拍出{goal}的感觉。"
        ),
        context=context,
        wardrobe_items=wardrobe_items,
        makeup_suffix="主推",
        hair_suffix="主推",
    )
    alternatives = [
        _variant(
            variant_id="variant-alt-relaxed",
            title="松弛日常备选",
            style_summary="减少造型压力，强化真实出行记录感。",
            context=context,
            wardrobe_items=wardrobe_items,
            makeup_suffix="更轻",
            hair_suffix="更随性",
        ),
        _variant(
            variant_id="variant-alt-premium",
            title="清冷高级备选",
            style_summary="压低色彩饱和度，突出线条、留白和质感。",
            context=context,
            wardrobe_items=wardrobe_items,
            makeup_suffix="更克制",
            hair_suffix="更利落",
        ),
    ]
    return validate_plan_contract(
        {
            "title": f"{place.name} 出片方案",
            "summary": "结合地点光线、机位、已有单品和拍照目标，"
            "优先生成低风险、可执行的出片方案。",
            "main_variant": main.model_dump(),
            "alternative_variants": [variant.model_dump() for variant in alternatives],
            "checklist": _build_checklist(context, wardrobe_items).model_dump(),
        }
    )


def _build_fallback_plan(
    user_id: str,
    request: PlanGenerationRequest,
    warning: str,
) -> tuple[Plan, list[str]]:
    place = request.place if request.place is not None else get_place(request.place_id or "")
    if place is None:
        raise AppError(
            code="place_not_found",
            message="未找到可用于兜底生成的地点",
            status_code=404,
        )

    template = build_general_plan_template()
    now = _now()
    plan = Plan(
        id=f"plan-{uuid4()}",
        user_id=user_id,
        title=f"{place.name} 出片方案",
        place=place,
        photo_goal=PhotoGoal(presets=[], custom_text="使用通用兜底方案继续"),
        wardrobe_items=[],
        summary=f"{warning} 已生成基础可执行方案，可稍后重试获得更个性化版本。",
        main_variant=template.main_variant,
        alternative_variants=template.alternative_variants,
        checklist=template.checklist,
        created_at=now,
        updated_at=now,
    )
    _plans_by_id[plan.id] = plan
    return plan, [warning, "图片参考暂未生成，但文字方案和准备清单可正常使用。"]


def _run_generation(user_id: str, request: PlanGenerationRequest) -> tuple[Plan, bool, list[str]]:
    if request.simulate_ai_failure:
        raise MockAIPlanGenerationError("AI 方案生成暂时失败")

    profile = get_profile(user_id)
    place = request.place if request.place is not None else get_place(request.place_id or "")
    if place is None:
        raise AppError(
            code="place_not_found",
            message="未找到地点，请重新选择或手动补充",
            status_code=404,
        )

    photo_goal = get_session_photo_goal(user_id, request.context_id).goal
    try:
        wardrobe = get_session_wardrobe(user_id, request.context_id)
        wardrobe_items = wardrobe.items
        wardrobe_skipped = wardrobe.skipped
    except AppError as exc:
        if exc.code != "wardrobe_not_found":
            raise
        wardrobe_items = []
        wardrobe_skipped = True

    context = build_ai_plan_input_context(
        user_profile=profile,
        place=place,
        wardrobe_items=wardrobe_items,
        photo_goal=photo_goal,
    )
    contract = _build_rule_based_contract(context, wardrobe_items)
    now = _now()
    warnings = ["本次未选择可用单品，已按基础单品生成方案。"] if wardrobe_skipped else []
    plan = Plan(
        id=f"plan-{uuid4()}",
        user_id=user_id,
        title=contract.title,
        place=place,
        photo_goal=photo_goal,
        wardrobe_items=wardrobe_items,
        summary=contract.summary,
        main_variant=contract.main_variant,
        alternative_variants=contract.alternative_variants,
        checklist=contract.checklist,
        created_at=now,
        updated_at=now,
    )
    plan, visual_warnings = enrich_plan_visual_references(
        plan,
        profile,
        simulate_image_failure=request.simulate_image_failure,
    )
    warnings.extend(visual_warnings)
    _plans_by_id[plan.id] = plan
    return plan, False, warnings


def _task_response(task_id: str) -> PlanGenerationTaskResponse:
    task = get_task(task_id)
    state = _plan_tasks_by_id.get(task_id)
    if state is None:
        raise AppError(code="plan_task_not_found", message="方案生成任务不存在", status_code=404)

    plan = _plans_by_id.get(state.plan_id) if state.plan_id else None
    return PlanGenerationTaskResponse(
        id=task.id,
        status=task.status,
        attempts=task.attempts,
        plan=plan,
        fallback_used=state.fallback_used,
        warnings=state.warnings or [],
        error=task.error,
    )


def create_plan_generation_task(
    user_id: str,
    request: PlanGenerationRequest,
) -> PlanGenerationTaskResponse:
    task = create_task(PLAN_GENERATION_KIND)
    _plan_tasks_by_id[task.id] = PlanTaskState(user_id=user_id, request=request, warnings=[])
    update_task_status(task.id, "running")
    _execute_plan_task(task.id)
    return _task_response(task.id)


def get_plan_generation_task(user_id: str, task_id: str) -> PlanGenerationTaskResponse:
    state = _plan_tasks_by_id.get(task_id)
    if state is None:
        raise AppError(code="plan_task_not_found", message="方案生成任务不存在", status_code=404)
    if state.user_id != user_id:
        raise AppError(code="forbidden", message="无权访问该方案生成任务", status_code=403)
    return _task_response(task_id)


def retry_plan_generation_task(
    user_id: str,
    task_id: str,
    payload: PlanGenerationRetryRequest | None = None,
) -> PlanGenerationTaskResponse:
    state = _plan_tasks_by_id.get(task_id)
    if state is None:
        raise AppError(code="plan_task_not_found", message="方案生成任务不存在", status_code=404)
    if state.user_id != user_id:
        raise AppError(code="forbidden", message="无权重试该方案生成任务", status_code=403)

    retry_payload = payload or PlanGenerationRetryRequest()
    request = state.request.model_copy(
        update={
            "use_fallback_on_failure": retry_payload.use_fallback_on_failure,
            "simulate_ai_failure": (
                state.request.simulate_ai_failure
                if retry_payload.simulate_ai_failure is None
                else retry_payload.simulate_ai_failure
            ),
            "simulate_image_failure": (
                state.request.simulate_image_failure
                if retry_payload.simulate_image_failure is None
                else retry_payload.simulate_image_failure
            ),
        }
    )
    _plan_tasks_by_id[task_id] = PlanTaskState(user_id=user_id, request=request, warnings=[])
    retry_task(task_id)
    update_task_status(task_id, "running")
    _execute_plan_task(task_id)
    return _task_response(task_id)


def _execute_plan_task(task_id: str) -> None:
    state = _plan_tasks_by_id[task_id]
    try:
        plan, fallback_used, warnings = _run_generation(state.user_id, state.request)
    except MockAIPlanGenerationError as exc:
        if not state.request.use_fallback_on_failure:
            _plan_tasks_by_id[task_id] = PlanTaskState(
                user_id=state.user_id,
                request=state.request,
                warnings=["AI 生成暂时失败，可点击重试。"],
            )
            update_task_status(task_id, "failed", error=str(exc))
            return
        plan, warnings = _build_fallback_plan(
            state.user_id,
            state.request,
            "AI 生成暂时失败，已使用通用模板兜底。",
        )
        fallback_used = True
    except AppError as exc:
        update_task_status(task_id, "failed", error=exc.message)
        raise
    except Exception as exc:
        update_task_status(task_id, "failed", error="方案生成失败，请稍后重试")
        raise AppError(
            code="plan_generation_failed",
            message="方案生成失败，请稍后重试",
            status_code=500,
        ) from exc

    _plan_tasks_by_id[task_id] = PlanTaskState(
        user_id=state.user_id,
        request=state.request,
        plan_id=plan.id,
        fallback_used=fallback_used,
        warnings=warnings,
    )
    update_task_status(
        task_id,
        "succeeded",
        result={"plan_id": plan.id, "fallback_used": fallback_used, "warnings": warnings},
    )


def _append_unique(items: list[str], value: str) -> list[str]:
    if value in items:
        return items
    return [*items, value]


def _append_checklist_item(
    plan: Plan,
    *,
    item_id: str,
    label: str,
    category: str,
) -> Plan:
    if any(item.id == item_id for item in plan.checklist.items):
        return plan
    checklist = plan.checklist.model_copy(
        update={
            "items": [
                *plan.checklist.items,
                ChecklistItem(id=item_id, label=label, category=category),
            ]
        }
    )
    return plan.model_copy(update={"checklist": checklist})


def _variant_with_outfit(variant: PlanVariant, **updates) -> PlanVariant:
    return variant.model_copy(update={"outfit": variant.outfit.model_copy(update=updates)})


def _variant_with_makeup(variant: PlanVariant, **updates) -> PlanVariant:
    return variant.model_copy(update={"makeup": variant.makeup.model_copy(update=updates)})


def _variant_with_hair(variant: PlanVariant, **updates) -> PlanVariant:
    return variant.model_copy(update={"hair": variant.hair.model_copy(update=updates)})


def _map_plan_variants(plan: Plan, adjuster) -> Plan:
    return plan.model_copy(
        update={
            "main_variant": adjuster(plan.main_variant),
            "alternative_variants": [
                adjuster(variant) for variant in plan.alternative_variants
            ],
        }
    )


def _scan_outfit_taboo_hits(plan: Plan, avoids: list[str]) -> list[str]:
    hits: list[str] = []
    variants = [plan.main_variant, *plan.alternative_variants]
    for avoid in avoids:
        if not avoid.strip():
            continue
        for variant in variants:
            outfit = variant.outfit
            values = [
                outfit.top,
                outfit.bottom,
                outfit.shoes,
                outfit.bag,
                *outfit.accessories,
                *outfit.colors,
                *outfit.alternatives,
                *outfit.purchase_suggestions,
            ]
            if any(avoid in value for value in values):
                hits.append(avoid)
                break
    return hits


def _replace_taboo_text(value: str, taboo_hits: list[str]) -> str:
    updated = value
    for taboo in taboo_hits:
        updated = updated.replace(taboo, "低风险基础款")
    return updated


def _replace_taboo_values(values: list[str], taboo_hits: list[str]) -> list[str]:
    return [_replace_taboo_text(value, taboo_hits) for value in values]


def _replace_taboo_in_plan(plan: Plan, taboo_hits: list[str]) -> Plan:
    if not taboo_hits:
        return plan

    def adjuster(variant: PlanVariant) -> PlanVariant:
        outfit = variant.outfit
        return _variant_with_outfit(
            variant,
            top=_replace_taboo_text(outfit.top, taboo_hits),
            bottom=_replace_taboo_text(outfit.bottom, taboo_hits),
            shoes=_replace_taboo_text(outfit.shoes, taboo_hits),
            bag=_replace_taboo_text(outfit.bag, taboo_hits),
            accessories=_replace_taboo_values(outfit.accessories, taboo_hits),
            colors=_replace_taboo_values(outfit.colors, taboo_hits),
            alternatives=_append_unique(
                _replace_taboo_values(outfit.alternatives, taboo_hits),
                "已将命中雷区的推荐替换为低风险、易复用的基础款。",
            ),
            purchase_suggestions=_replace_taboo_values(outfit.purchase_suggestions, taboo_hits),
            avoid_notes=_append_unique(
                outfit.avoid_notes,
                f"已避开本次雷区：{'、'.join(taboo_hits)}",
            ),
        )

    return _map_plan_variants(plan, adjuster)


def _infer_presets_from_instruction(instruction: str | None) -> list[PlanAdjustmentPreset]:
    text = instruction or ""
    inferred: list[PlanAdjustmentPreset] = []
    keyword_map: list[tuple[PlanAdjustmentPreset, tuple[str, ...]]] = [
        ("use_owned_items", ("已有", "现有", "自己的", "单品")),
        ("reduce_exposure", ("少露", "减少露肤", "低露肤", "保守")),
        ("increase_slimming", ("显瘦", "利落", "修饰")),
        ("simplify_makeup", ("淡妆", "简单", "简单妆", "简化妆", "少化")),
        ("intensify_makeup", ("浓一点", "加强妆", "更上镜", "明显妆")),
        ("switch_to_pants", ("裤", "裤装")),
        ("switch_to_skirt", ("裙", "裙装", "半裙")),
        ("change_hair", ("头发", "发型", "卷发", "扎发")),
        ("add_sweetness", ("甜", "少女", "温柔")),
        ("add_coolness", ("酷", "甜酷", "清冷", "帅")),
        ("cold_weather", ("冷", "降温", "冬", "秋")),
        ("hot_weather", ("热", "夏", "出汗", "清爽")),
        ("avoid_taboo", ("雷区", "避开", "不要")),
    ]
    for preset, keywords in keyword_map:
        if any(keyword in text for keyword in keywords) and preset not in inferred:
            inferred.append(preset)
    if not inferred and text.strip():
        inferred.append("change_style")
    return inferred


def _owned_item_update(
    plan: Plan,
    warnings: list[str],
) -> Plan:
    if not plan.wardrobe_items:
        warnings.append("本次没有已选单品，已保留原穿搭并补充替代建议。")
        return _map_plan_variants(
            plan,
            lambda variant: _variant_with_outfit(
                variant,
                alternatives=_append_unique(
                    variant.outfit.alternatives,
                    "补充本次可用单品后，可再次点击“用已有单品”细化穿搭。",
                ),
            ),
        )

    def adjuster(variant: PlanVariant) -> PlanVariant:
        outfit = variant.outfit
        return _variant_with_outfit(
            variant,
            top=_pick_item(plan.wardrobe_items, "top", outfit.top),
            bottom=_pick_item(plan.wardrobe_items, "bottom", outfit.bottom),
            shoes=_pick_item(plan.wardrobe_items, "shoes", outfit.shoes),
            bag=_pick_item(plan.wardrobe_items, "bag", outfit.bag),
            accessories=[
                _pick_item(plan.wardrobe_items, "accessory", outfit.accessories[0])
                if outfit.accessories
                else _pick_item(plan.wardrobe_items, "accessory", "低调配饰")
            ],
            alternatives=_append_unique(outfit.alternatives, "优先从本次已选单品中找同色系替代。"),
            purchase_suggestions=["本次优先不新增购买，只补齐缺失的基础配饰或妆发用品。"],
        )

    return _map_plan_variants(plan, adjuster)


def _apply_adjustment_preset(
    plan: Plan,
    preset: PlanAdjustmentPreset,
    warnings: list[str],
    taboo_hits: list[str],
) -> Plan:
    if preset == "use_owned_items":
        return _owned_item_update(plan, warnings)

    if preset == "reduce_exposure":
        adjusted = _map_plan_variants(
            plan,
            lambda variant: _variant_with_outfit(
                variant,
                top=f"{variant.outfit.top}，外搭轻薄开衫或衬衫",
                bottom=f"{variant.outfit.bottom}，优先选择不过短的长度",
                alternatives=_append_unique(
                    variant.outfit.alternatives,
                    "把吊带、短裙等露肤单品替换为轻薄外搭或中长款下装。",
                ),
                avoid_notes=_append_unique(variant.outfit.avoid_notes, "避免过度露肤和低俗表达。"),
            ),
        )
        return _append_checklist_item(
            adjusted,
            item_id="adjust-reduce-exposure",
            label="多带一件轻薄外搭，现场可根据温度和镜头效果调整露肤度",
            category="clothes",
        )

    if preset == "increase_slimming":
        adjusted = _map_plan_variants(
            plan,
            lambda variant: variant.model_copy(
                update={
                    "style_summary": (
                        f"{variant.style_summary} 通过顺色、竖向线条和低机位构图增强利落感。"
                    ),
                    "outfit": variant.outfit.model_copy(
                        update={
                            "colors": _append_unique(variant.outfit.colors, "顺色系"),
                            "alternatives": _append_unique(
                                variant.outfit.alternatives,
                                "优先选垂坠感面料和竖向线条，不做身材改造类建议。",
                            ),
                        }
                    ),
                    "shooting_guide": variant.shooting_guide.model_copy(
                        update={
                            "angle": "平视或略低机位，人物站直后微侧身，强调线条而非改变身体。"
                        }
                    ),
                }
            ),
        )
        return adjusted

    if preset == "simplify_makeup":
        return _map_plan_variants(
            plan,
            lambda variant: _variant_with_makeup(
                variant,
                style=f"更轻量的{variant.makeup.style}",
                steps=[
                    "保留轻薄底妆和基础遮瑕",
                    "眼妆只用浅棕色铺色，减少复杂晕染",
                    "用一支自然色唇膏完成唇颊呼应",
                ],
            ),
        )

    if preset == "intensify_makeup":
        return _map_plan_variants(
            plan,
            lambda variant: _variant_with_makeup(
                variant,
                style=f"更适合镜头的{variant.makeup.style}",
                steps=[
                    *variant.makeup.steps,
                    "加深睫毛根部和眼尾阴影，镜头里更有神",
                    "腮红和唇色提高半档饱和度，但保持干净不过度。",
                ],
            ),
        )

    if preset == "switch_to_pants":
        return _append_checklist_item(
            _map_plan_variants(
                plan,
                lambda variant: _variant_with_outfit(
                    variant,
                    bottom="高腰直筒长裤或垂坠阔腿裤",
                    alternatives=_append_unique(
                        variant.outfit.alternatives,
                        "如果原方案是裙装，优先换成同色系直筒裤或阔腿裤。",
                    ),
                ),
            ),
            item_id="adjust-pants",
            label="确认裤装长度和鞋跟高度，避免现场拖地或行动不便",
            category="clothes",
        )

    if preset == "switch_to_skirt":
        return _append_checklist_item(
            _map_plan_variants(
                plan,
                lambda variant: _variant_with_outfit(
                    variant,
                    bottom="中长 A 字半裙或利落伞裙",
                    alternatives=_append_unique(
                        variant.outfit.alternatives,
                        "如果原方案是裤装，换成同色系中长裙并保留舒适鞋款。",
                    ),
                ),
            ),
            item_id="adjust-skirt",
            label="试坐、试走裙装，确认长度适合拍照动作和通勤",
            category="clothes",
        )

    if preset == "change_hair":
        return _append_checklist_item(
            _map_plan_variants(
                plan,
                lambda variant: _variant_with_hair(
                    variant,
                    style=f"{variant.hair.style}，改为半扎或自然低马尾版本",
                    change_suggestions=[
                        "不做剪染等不可逆改变，只调整发根蓬松和发尾弧度",
                        "拍半身时留一侧碎发，拍全身时把头发收得更利落",
                    ],
                    accessories=_append_unique(variant.hair.accessories, "小号抓夹"),
                ),
            ),
            item_id="adjust-hair-tool",
            label="多带发夹、抓夹和小梳子，现场可快速换发型",
            category="hair",
        )

    if preset == "add_sweetness":
        return _map_plan_variants(
            plan,
            lambda variant: variant.model_copy(
                update={
                    "style_summary": f"{variant.style_summary} 增加柔和甜感，但保持日常可执行。",
                    "outfit": variant.outfit.model_copy(
                        update={
                            "colors": _append_unique(variant.outfit.colors, "柔和粉白"),
                            "accessories": _append_unique(
                                variant.outfit.accessories,
                                "小珍珠或蝴蝶结元素",
                            ),
                        }
                    ),
                    "makeup": variant.makeup.model_copy(
                        update={"style": f"柔和甜感版 {variant.makeup.style}"}
                    ),
                }
            ),
        )

    if preset == "add_coolness":
        return _map_plan_variants(
            plan,
            lambda variant: variant.model_copy(
                update={
                    "style_summary": f"{variant.style_summary} 增加清冷酷感，色彩更克制。",
                    "outfit": variant.outfit.model_copy(
                        update={
                            "colors": _append_unique(variant.outfit.colors, "黑白灰"),
                            "accessories": _append_unique(variant.outfit.accessories, "金属细项链"),
                        }
                    ),
                    "makeup": variant.makeup.model_copy(
                        update={"style": f"清冷利落版 {variant.makeup.style}"}
                    ),
                }
            ),
        )

    if preset == "cold_weather":
        return _append_checklist_item(
            _map_plan_variants(
                plan,
                lambda variant: _variant_with_outfit(
                    variant,
                    top=f"{variant.outfit.top}，叠穿针织或薄外套",
                    alternatives=_append_unique(
                        variant.outfit.alternatives,
                        "冷天优先加同色系外套和围巾，不破坏整体配色。",
                    ),
                ),
            ),
            item_id="adjust-cold-weather",
            label="带外套、暖宝宝或围巾，拍摄间隙保暖",
            category="pre_trip",
        )

    if preset == "hot_weather":
        return _append_checklist_item(
            _map_plan_variants(
                plan,
                lambda variant: _variant_with_outfit(
                    variant,
                    top="透气短袖、薄衬衫或轻薄针织",
                    alternatives=_append_unique(
                        variant.outfit.alternatives,
                        "热天优先选透气面料，准备吸油纸和补妆用品。",
                    ),
                ),
            ),
            item_id="adjust-hot-weather",
            label="带纸巾、吸油纸、小风扇和补妆用品，避开正午暴晒",
            category="pre_trip",
        )

    if preset == "avoid_taboo":
        if not taboo_hits:
            warnings.append("当前方案没有命中已填写的穿搭雷区。")
            return plan
        return _replace_taboo_in_plan(plan, taboo_hits)

    return _map_plan_variants(
        plan,
        lambda variant: variant.model_copy(
            update={
                "style_summary": f"{variant.style_summary} 已切换为更鲜明的新风格版本。",
                "outfit": variant.outfit.model_copy(
                    update={
                        "colors": _append_unique(variant.outfit.colors, "新的主色呼应"),
                        "alternatives": _append_unique(
                            variant.outfit.alternatives,
                            "保留地点适配和舒适度，只调整风格表达。",
                        ),
                    }
                ),
            }
        ),
    )


def adjust_plan(
    user_id: str,
    plan_id: str,
    payload: PlanAdjustRequest,
) -> PlanAdjustResponse:
    original_plan = get_plan(user_id, plan_id)
    profile = get_profile(user_id)
    warnings: list[str] = []
    before_taboo_hits = _scan_outfit_taboo_hits(original_plan, profile.outfit_avoids)
    presets: list[PlanAdjustmentPreset] = []

    if payload.preset:
        presets.append(payload.preset)
    for inferred in _infer_presets_from_instruction(payload.instruction):
        if inferred not in presets:
            presets.append(inferred)

    adjusted = original_plan
    for preset in presets:
        current_hits = _scan_outfit_taboo_hits(adjusted, profile.outfit_avoids)
        adjusted = _apply_adjustment_preset(adjusted, preset, warnings, current_hits)

    instruction = (payload.instruction or "").strip()
    if instruction:
        adjusted = adjusted.model_copy(
            update={
                "summary": f"{adjusted.summary} 已按你的要求补充调整：{instruction}",
                "main_variant": adjusted.main_variant.model_copy(
                    update={
                        "style_summary": (
                            f"{adjusted.main_variant.style_summary} 本版重点响应：{instruction}"
                        )
                    }
                ),
            }
        )
        adjusted = _append_checklist_item(
            adjusted,
            item_id=f"adjust-instruction-{adjusted.version + 1}",
            label=f"出发前复查自定义调整：{instruction}",
            category="pre_trip",
        )

    after_taboo_hits = _scan_outfit_taboo_hits(adjusted, profile.outfit_avoids)
    if after_taboo_hits:
        warnings.append("当前方案仍可能命中穿搭雷区，可点击“一键替换雷区”。")
    elif before_taboo_hits:
        warnings.append("已替换命中的穿搭雷区。")

    now = _now()
    reason_parts = [ADJUSTMENT_LABELS[preset] for preset in presets]
    if instruction:
        reason_parts.append(instruction)
    reason = "、".join(reason_parts)
    adjusted = adjusted.model_copy(
        update={
            "version": original_plan.version + 1,
            "updated_at": now,
        }
    )
    _plans_by_id[plan_id] = adjusted
    records = _plan_adjustments_by_plan_id.setdefault(plan_id, [])
    records.append(
        PlanAdjustmentRecord(
            before=original_plan,
            after=adjusted,
            reason=reason,
            created_at=now,
        )
    )
    return PlanAdjustResponse(
        plan=adjusted,
        applied_summary=reason,
        adjustment_count=len(records),
        taboo_hits=after_taboo_hits,
        warnings=warnings,
    )


def get_plan(user_id: str, plan_id: str) -> Plan:
    plan = _plans_by_id.get(plan_id)
    if plan is None:
        raise AppError(code="plan_not_found", message="方案不存在", status_code=404)
    if plan.user_id != user_id:
        raise AppError(code="forbidden", message="无权访问该方案", status_code=403)
    return plan


def list_user_plans(user_id: str) -> PlanListResponse:
    plans = sorted(
        (plan for plan in _plans_by_id.values() if plan.user_id == user_id),
        key=lambda plan: plan.created_at,
        reverse=True,
    )
    return PlanListResponse(plans=plans)


def delete_plan_history(user_id: str, plan_id: str) -> PlanDeleteResponse:
    get_plan(user_id, plan_id)
    _plans_by_id.pop(plan_id, None)
    _favorites_by_user_plan.pop((user_id, plan_id), None)
    return PlanDeleteResponse(deleted=True, plan_id=plan_id)


def favorite_plan(user_id: str, plan_id: str) -> PlanFavoriteResponse:
    plan = get_plan(user_id, plan_id)
    key = (user_id, plan_id)
    favorite = _favorites_by_user_plan.get(key)
    if favorite is None:
        favorite = Favorite(
            id=f"favorite-{uuid4()}",
            user_id=user_id,
            plan_id=plan_id,
            created_at=_now(),
        )
        _favorites_by_user_plan[key] = favorite
    return PlanFavoriteResponse(favorite=favorite, plan=plan)


def unfavorite_plan(user_id: str, plan_id: str) -> PlanFavoriteDeleteResponse:
    get_plan(user_id, plan_id)
    _favorites_by_user_plan.pop((user_id, plan_id), None)
    return PlanFavoriteDeleteResponse(deleted=True, plan_id=plan_id)


def list_favorite_plans(user_id: str) -> FavoritePlanListResponse:
    favorites = sorted(
        (favorite for favorite in _favorites_by_user_plan.values() if favorite.user_id == user_id),
        key=lambda favorite: favorite.created_at,
        reverse=True,
    )
    items = [
        FavoritePlanItem(favorite=favorite, plan=plan)
        for favorite in favorites
        if (plan := _plans_by_id.get(favorite.plan_id)) is not None
    ]
    return FavoritePlanListResponse(items=items)


CHECKLIST_CATEGORY_LABELS = {
    "clothes": "衣服",
    "shoes_bags_accessories": "鞋包配饰",
    "makeup": "妆容用品",
    "hair": "发型工具 / 发饰",
    "props": "拍摄道具",
    "booking": "预约 / 营业提醒",
    "pre_trip": "出行前检查",
}


def _build_checklist_export_text(plan: Plan) -> str:
    lines = [
        f"{plan.title} 准备清单",
        f"地点：{plan.place.name}",
        f"方案版本：v{plan.version}",
        "",
    ]
    for category, label in CHECKLIST_CATEGORY_LABELS.items():
        items = [item for item in plan.checklist.items if item.category == category]
        if not items:
            continue
        lines.append(f"## {label}")
        lines.extend(f"- [{'x' if item.checked else ' '}] {item.label}" for item in items)
        lines.append("")
    lines.append("出发前再次确认营业时间、天气、电量和补妆用品。")
    return "\n".join(lines).strip() + "\n"


def export_plan_checklist(user_id: str, plan_id: str) -> PlanChecklistExportResponse:
    plan = get_plan(user_id, plan_id)
    safe_name = "".join(char if char.isalnum() else "-" for char in plan.place.name).strip("-")
    filename = f"{safe_name or 'photogenic'}-checklist-v{plan.version}.txt"
    return PlanChecklistExportResponse(
        plan_id=plan.id,
        filename=filename,
        text=_build_checklist_export_text(plan),
    )


def _public_snapshot_from_plan(plan: Plan) -> PublicPlanSnapshot:
    return PublicPlanSnapshot(**plan.model_dump(exclude={"user_id"}))


def create_plan_share_link(user_id: str, plan_id: str) -> PlanShareCreateResponse:
    plan = get_plan(user_id, plan_id)
    now = _now()
    token = f"share-{uuid4().hex}"
    share_link = ShareLink(
        id=f"share-link-{uuid4()}",
        plan_id=plan.id,
        token=token,
        public_snapshot=_public_snapshot_from_plan(plan),
        created_at=now,
    )
    _share_links_by_token[token] = share_link
    return PlanShareCreateResponse(share_link=share_link)


def get_public_plan_share(token: str) -> PlanPublicShareResponse:
    share_link = _share_links_by_token.get(token)
    if share_link is None:
        raise AppError(
            code="share_link_not_found",
            message="分享链接不存在或已失效",
            status_code=404,
        )
    return PlanPublicShareResponse(
        token=share_link.token,
        public_snapshot=share_link.public_snapshot,
    )


def regenerate_plan_reference_images(
    user_id: str,
    plan_id: str,
    payload: PlanReferenceImageRegenerateRequest,
) -> PlanReferenceImageRegenerateResponse:
    plan = get_plan(user_id, plan_id)
    profile = get_profile(user_id)
    updated_plan, warnings = enrich_plan_visual_references(
        plan,
        profile,
        simulate_image_failure=payload.simulate_image_failure,
    )
    updated_plan = updated_plan.model_copy(update={"updated_at": _now()})
    _plans_by_id[plan_id] = updated_plan
    return PlanReferenceImageRegenerateResponse(plan=updated_plan, warnings=warnings)


def reset_plan_state() -> None:
    _plans_by_id.clear()
    _plan_tasks_by_id.clear()
    _plan_adjustments_by_plan_id.clear()
    _share_links_by_token.clear()
    _favorites_by_user_plan.clear()
