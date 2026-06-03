from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient

from app.core.errors import AppError
from app.main import app
from app.schemas.domain import PhotoGoal, Place, SessionWardrobeItem, UserProfile
from app.services.auth_service import reset_auth_state
from app.services.plan_contract_service import (
    SAFETY_RULES,
    build_ai_plan_input_context,
    build_general_plan_template,
    get_plan_rules,
    get_plan_schema,
    validate_plan_contract,
)

client = TestClient(app)


def setup_function():
    reset_auth_state()


def auth_headers():
    client.post("/auth/code", json={"channel": "phone", "account": "13800000005"})
    response = client.post(
        "/auth/verify",
        json={"channel": "phone", "account": "13800000005", "code": "123456"},
    )
    return {"Authorization": f"Bearer {response.json()['data']['token']}"}


def user_profile():
    now = datetime.now(UTC)
    return UserProfile(
        id="profile-1",
        user_id="user-1",
        expression="自然女性化",
        age_range="25-30",
        height="165cm",
        body_type="匀称",
        skin_tone="中性一白",
        face_shape="鹅蛋脸",
        hair_length="锁骨发",
        hair_color="黑茶色",
        daily_style=["简洁"],
        exposure_preference="低露肤",
        makeup_skill="日常熟练",
        outfit_avoids=["荧光色"],
        region_season="上海春季",
        privacy_consent=True,
        created_at=now,
        updated_at=now,
    )


def test_plan_contract_schema_rules_and_template_are_valid():
    schema = get_plan_schema()
    rules = get_plan_rules()
    template = build_general_plan_template()

    assert "main_variant" in schema["properties"]
    assert "checklist" in rules["required_modules"]
    assert rules["safety_rules"]["disallow_medical_advice"] is True
    assert len(template.alternative_variants) == 2
    assert template.checklist.items


def test_plan_contract_rejects_missing_required_sections():
    invalid = build_general_plan_template().model_dump()
    invalid["checklist"] = {"items": []}

    with pytest.raises(AppError) as error:
        validate_plan_contract(invalid)

    assert error.value.code == "invalid_plan_contract"


def test_ai_input_context_contains_profile_place_goal_and_boundaries():
    place = Place(
        id="place-1",
        name="测试咖啡店",
        lighting="窗边自然光",
        indoor_outdoor="indoor",
        photo_spots=["窗边座位"],
        opening_hours="10:00-22:00",
        best_photo_time="下午",
        crowd_level="中",
    )
    context = build_ai_plan_input_context(
        user_profile=user_profile(),
        place=place,
        wardrobe_items=[
            SessionWardrobeItem(id="item-1", category="top", name="白衬衫", color="白色")
        ],
        photo_goal=PhotoGoal(presets=["relaxed"], custom_text="自然一点"),
    )

    assert context.outfit_avoids == ["荧光色"]
    assert context.exposure_preference == "低露肤"
    assert context.region_season == "上海春季"
    assert context.place_availability.photo_spots == ["窗边座位"]
    assert SAFETY_RULES.avoid_user_outfit_taboo is True


def test_plan_contract_debug_endpoints_require_login_and_return_contract_data():
    unauthorized = client.get("/plan-contract/schema")
    assert unauthorized.status_code == 401

    headers = auth_headers()
    schema_response = client.get("/plan-contract/schema", headers=headers)
    rules_response = client.get("/plan-contract/rules", headers=headers)
    template_response = client.get("/plan-contract/template", headers=headers)

    assert schema_response.status_code == 200
    assert rules_response.status_code == 200
    assert template_response.status_code == 200
    assert template_response.json()["data"]["main_variant"]["outfit"]["top"]
