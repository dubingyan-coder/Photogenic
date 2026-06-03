from typing import Literal
from urllib.parse import quote

from app.schemas.domain import Plan, PlanVariant, PosePlan, UserProfile
from app.services.external_content_service import (
    get_hair_tutorial_cards,
    get_makeup_tutorial_cards,
    validate_external_tutorial_cards,
)

ReferenceImageKind = Literal["outfit", "makeup", "hair", "pose"]


def _svg_data_url(title: str, subtitle: str, *, muted: bool = False) -> str:
    background = "%23f3f4f6" if muted else "%23eef6f0"
    accent = "%239ca3af" if muted else "%235a7d63"
    safe_title = quote(title)
    safe_subtitle = quote(subtitle)
    return (
        "data:image/svg+xml;utf8,"
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 720 960'>"
        f"<rect width='720' height='960' fill='{background}'/>"
        f"<circle cx='540' cy='170' r='96' fill='{accent}' opacity='0.18'/>"
        f"<rect x='72' y='96' width='360' height='520' rx='180' fill='{accent}' opacity='0.22'/>"
        "<rect x='112' y='650' width='496' height='170' rx='28' fill='%23ffffff'/>"
        f"<text x='140' y='722' font-size='42' fill='%23232a2f'>{safe_title}</text>"
        f"<text x='140' y='778' font-size='24' fill='%236b7280'>{safe_subtitle}</text>"
        "</svg>"
    )


def _reference_image_url(
    kind: ReferenceImageKind,
    variant: PlanVariant,
    profile: UserProfile,
) -> str:
    similarity_hint = f"{profile.expression} / {profile.hair_length} / {profile.hair_color}"
    labels = {
        "outfit": "穿搭参考图",
        "makeup": "妆容参考图",
        "hair": "发型参考图",
        "pose": "姿势参考图",
    }
    return _svg_data_url(labels[kind], f"{variant.title} · {similarity_hint}")


def fallback_reference_image_url(kind: ReferenceImageKind) -> str:
    labels = {
        "outfit": "穿搭占位图",
        "makeup": "妆容占位图",
        "hair": "发型占位图",
        "pose": "姿势占位图",
    }
    return _svg_data_url(labels[kind], "图片生成暂时失败，可重新生成", muted=True)


def _enrich_variant(
    variant: PlanVariant,
    profile: UserProfile,
    *,
    simulate_image_failure: bool,
) -> PlanVariant:
    outfit_url = (
        fallback_reference_image_url("outfit")
        if simulate_image_failure
        else _reference_image_url("outfit", variant, profile)
    )
    makeup_url = (
        fallback_reference_image_url("makeup")
        if simulate_image_failure
        else _reference_image_url("makeup", variant, profile)
    )
    hair_url = (
        fallback_reference_image_url("hair")
        if simulate_image_failure
        else _reference_image_url("hair", variant, profile)
    )
    pose_url = (
        fallback_reference_image_url("pose")
        if simulate_image_failure
        else _reference_image_url("pose", variant, profile)
    )
    poses: list[PosePlan] = [
        pose.model_copy(update={"reference_image_url": pose_url}) for pose in variant.poses
    ]
    makeup_tutorials = validate_external_tutorial_cards(
        get_makeup_tutorial_cards(profile.makeup_skill)
    )
    hair_tutorials = validate_external_tutorial_cards(get_hair_tutorial_cards(profile.hair_length))

    return variant.model_copy(
        update={
            "outfit": variant.outfit.model_copy(update={"reference_image_url": outfit_url}),
            "makeup": variant.makeup.model_copy(
                update={"reference_image_url": makeup_url, "tutorials": makeup_tutorials}
            ),
            "hair": variant.hair.model_copy(
                update={"reference_image_url": hair_url, "tutorials": hair_tutorials}
            ),
            "poses": poses,
        }
    )


def enrich_plan_visual_references(
    plan: Plan,
    profile: UserProfile,
    *,
    simulate_image_failure: bool = False,
) -> tuple[Plan, list[str]]:
    updated = plan.model_copy(
        update={
            "main_variant": _enrich_variant(
                plan.main_variant,
                profile,
                simulate_image_failure=simulate_image_failure,
            ),
            "alternative_variants": [
                _enrich_variant(
                    variant,
                    profile,
                    simulate_image_failure=simulate_image_failure,
                )
                for variant in plan.alternative_variants
            ],
        }
    )
    warnings = []
    if simulate_image_failure:
        warnings.append("图片生成暂时失败，已展示默认占位图，文字方案不受影响。")
    return updated, warnings
