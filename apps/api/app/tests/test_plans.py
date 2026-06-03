from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import reset_auth_state
from app.services.photo_goal_service import reset_photo_goal_state
from app.services.plan_service import reset_plan_state
from app.services.profile_service import reset_profile_state
from app.services.task_service import reset_task_state
from app.services.wardrobe_service import reset_wardrobe_state

client = TestClient(app)


def setup_function():
    reset_auth_state()
    reset_profile_state()
    reset_photo_goal_state()
    reset_wardrobe_state()
    reset_plan_state()
    reset_task_state()


def auth_headers(account="13800000006"):
    client.post("/auth/code", json={"channel": "phone", "account": account})
    response = client.post(
        "/auth/verify",
        json={"channel": "phone", "account": account, "code": "123456"},
    )
    return {"Authorization": f"Bearer {response.json()['data']['token']}"}


def profile_payload(**overrides):
    payload = {
        "expression": "自然女性化",
        "age_range": "25-30",
        "height": "165cm",
        "body_type": "匀称",
        "skin_tone": "中性一白",
        "face_shape": "鹅蛋脸",
        "hair_length": "锁骨发",
        "hair_color": "黑茶色",
        "daily_style": ["简洁", "松弛"],
        "exposure_preference": "低露肤",
        "makeup_skill": "日常熟练",
        "outfit_avoids": ["荧光色"],
        "region_season": "上海春季",
        "privacy_consent": True,
    }
    payload.update(overrides)
    return payload


def seed_generation_context(headers, context_id="context-1"):
    client.put("/profiles/me", json=profile_payload(), headers=headers)
    client.put(
        "/wardrobe/sessions",
        json={
            "context_id": context_id,
            "items": [
                {
                    "id": "top-shirt-white",
                    "category": "top",
                    "name": "白衬衫",
                    "color": "白色",
                    "is_custom": False,
                },
                {
                    "id": "bottom-jeans-straight",
                    "category": "bottom",
                    "name": "直筒牛仔裤",
                    "color": "牛仔蓝",
                    "is_custom": False,
                },
            ],
            "skipped": False,
        },
        headers=headers,
    )
    client.put(
        "/photo-goals/sessions",
        json={"context_id": context_id, "presets": ["slim", "relaxed"], "custom_text": "自然一点"},
        headers=headers,
    )


def create_seeded_plan(headers, context_id="context-1"):
    seed_generation_context(headers, context_id)
    created = client.post(
        "/plans/generation-tasks",
        json={"context_id": context_id, "place_id": "place-arabica-wukang"},
        headers=headers,
    )
    assert created.status_code == 200
    return created.json()["data"]["plan"]


def test_generate_mock_plan_keeps_legacy_endpoint():
    response = client.post(
        "/plans/generate",
        json={
            "place": {"name": "测试咖啡店", "city": "上海"},
            "wardrobe_items": ["白衬衫", "牛仔裤"],
            "photo_goal": {"presets": ["松弛", "显瘦"], "custom_text": "自然一点"},
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["error"] is None
    assert body["data"]["id"] == "mock-plan-001"
    assert body["data"]["checklist"]


def test_create_plan_generation_task_returns_full_plan_and_can_be_read():
    headers = auth_headers()
    seed_generation_context(headers)

    created = client.post(
        "/plans/generation-tasks",
        json={"context_id": "context-1", "place_id": "place-arabica-wukang"},
        headers=headers,
    )

    assert created.status_code == 200
    task = created.json()["data"]
    assert task["status"] == "succeeded"
    assert task["plan"]["title"] == "上海 % Arabica 武康路店 出片方案"
    assert task["plan"]["main_variant"]["outfit"]["top"] == "白色白衬衫"
    assert task["plan"]["main_variant"]["outfit"]["reference_image_url"].startswith(
        "data:image/svg+xml"
    )
    assert task["plan"]["main_variant"]["makeup"]["reference_image_url"].startswith(
        "data:image/svg+xml"
    )
    assert task["plan"]["main_variant"]["hair"]["reference_image_url"].startswith(
        "data:image/svg+xml"
    )
    assert task["plan"]["main_variant"]["poses"][0]["reference_image_url"].startswith(
        "data:image/svg+xml"
    )
    makeup_tutorial = task["plan"]["main_variant"]["makeup"]["tutorials"][0]
    hair_tutorial = task["plan"]["main_variant"]["hair"]["tutorials"][0]
    assert set(makeup_tutorial.keys()) == {
        "id",
        "title",
        "cover_url",
        "platform",
        "creator_name",
        "url",
    }
    assert makeup_tutorial["url"].startswith("https://")
    assert hair_tutorial["platform"] in {"小红书", "Bilibili"}
    assert len(task["plan"]["alternative_variants"]) == 2
    assert {item["category"] for item in task["plan"]["checklist"]["items"]} >= {
        "clothes",
        "makeup",
        "hair",
        "props",
        "booking",
        "pre_trip",
    }

    fetched = client.get(f"/plans/generation-tasks/{task['id']}", headers=headers)
    assert fetched.status_code == 200
    assert fetched.json()["data"]["plan"]["id"] == task["plan"]["id"]

    plan = client.get(f"/plans/{task['plan']['id']}", headers=headers)
    assert plan.status_code == 200
    assert plan.json()["data"]["place"]["name"] == "上海 % Arabica 武康路店"


def test_image_generation_failure_uses_placeholders_without_blocking_text_plan():
    headers = auth_headers()
    seed_generation_context(headers)

    created = client.post(
        "/plans/generation-tasks",
        json={
            "context_id": "context-1",
            "place_id": "place-arabica-wukang",
            "simulate_image_failure": True,
        },
        headers=headers,
    )

    assert created.status_code == 200
    task = created.json()["data"]
    assert task["status"] == "succeeded"
    assert "图片生成暂时失败" in task["warnings"][0]
    assert task["plan"]["summary"]
    assert task["plan"]["main_variant"]["outfit"]["reference_image_url"].startswith(
        "data:image/svg+xml"
    )
    assert task["plan"]["main_variant"]["makeup"]["tutorials"]


def test_regenerate_reference_images_can_refresh_or_return_placeholders():
    headers = auth_headers()
    seed_generation_context(headers)
    created = client.post(
        "/plans/generation-tasks",
        json={"context_id": "context-1", "place_id": "place-arabica-wukang"},
        headers=headers,
    )
    plan_id = created.json()["data"]["plan"]["id"]

    regenerated = client.post(
        f"/plans/{plan_id}/reference-images/regenerate",
        json={"simulate_image_failure": True},
        headers=headers,
    )

    assert regenerated.status_code == 200
    data = regenerated.json()["data"]
    assert "图片生成暂时失败" in data["warnings"][0]
    assert data["plan"]["main_variant"]["hair"]["reference_image_url"].startswith(
        "data:image/svg+xml"
    )
    assert data["plan"]["main_variant"]["hair"]["tutorials"][0]["url"].startswith("https://")


def test_generation_requires_login_profile_place_and_photo_goal():
    unauthorized = client.post(
        "/plans/generation-tasks",
        json={"context_id": "context-1", "place_id": "place-arabica-wukang"},
    )
    assert unauthorized.status_code == 401

    headers = auth_headers()
    missing_profile = client.post(
        "/plans/generation-tasks",
        json={"context_id": "context-1", "place_id": "place-arabica-wukang"},
        headers=headers,
    )
    assert missing_profile.status_code == 404
    assert missing_profile.json()["error"]["code"] == "profile_not_found"

    client.put("/profiles/me", json=profile_payload(), headers=headers)
    missing_goal = client.post(
        "/plans/generation-tasks",
        json={"context_id": "context-1", "place_id": "place-arabica-wukang"},
        headers=headers,
    )
    assert missing_goal.status_code == 404
    assert missing_goal.json()["error"]["code"] == "photo_goal_not_found"


def test_generation_failure_status_and_retry_with_fallback_template():
    headers = auth_headers()
    created = client.post(
        "/plans/generation-tasks",
        json={
            "context_id": "context-1",
            "place_id": "place-arabica-wukang",
            "simulate_ai_failure": True,
            "use_fallback_on_failure": False,
        },
        headers=headers,
    )

    assert created.status_code == 200
    failed = created.json()["data"]
    assert failed["status"] == "failed"
    assert failed["plan"] is None
    assert failed["error"] == "AI 方案生成暂时失败"

    retried = client.post(
        f"/plans/generation-tasks/{failed['id']}/retry",
        json={"simulate_ai_failure": True, "use_fallback_on_failure": True},
        headers=headers,
    )

    assert retried.status_code == 200
    task = retried.json()["data"]
    assert task["status"] == "succeeded"
    assert task["attempts"] == 1
    assert task["fallback_used"] is True
    assert task["plan"]["main_variant"]["title"] == "通用主推方案"
    assert "兜底" in task["warnings"][0]


def test_generate_plan_validates_request_shape():
    response = client.post(
        "/plans/generate",
        json={"place": {"name": ""}, "photo_goal": {"presets": []}},
    )
    assert response.status_code == 422
    body = response.json()
    assert body["data"] is None
    assert body["error"]["code"] == "validation_error"


def test_adjust_plan_with_preset_updates_related_module_and_version():
    headers = auth_headers()
    plan = create_seeded_plan(headers)

    response = client.post(
        f"/plans/{plan['id']}/adjust",
        json={"preset": "switch_to_skirt"},
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["plan"]["version"] == plan["version"] + 1
    assert data["plan"]["main_variant"]["outfit"]["bottom"] == "中长 A 字半裙或利落伞裙"
    assert data["adjustment_count"] == 1
    assert data["applied_summary"] == "换成裙装"
    assert any(item["id"] == "adjust-skirt" for item in data["plan"]["checklist"]["items"])


def test_adjust_plan_with_natural_language_keeps_plan_and_records_instruction():
    headers = auth_headers()
    plan = create_seeded_plan(headers)

    response = client.post(
        f"/plans/{plan['id']}/adjust",
        json={"instruction": "想要更甜一点，但妆容简单一些"},
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["plan"]["version"] == 2
    assert "甜" in data["plan"]["main_variant"]["style_summary"]
    assert data["plan"]["main_variant"]["makeup"]["steps"] == [
        "保留轻薄底妆和基础遮瑕",
        "眼妆只用浅棕色铺色，减少复杂晕染",
        "用一支自然色唇膏完成唇颊呼应",
    ]
    assert "想要更甜一点" in data["plan"]["summary"]


def test_adjust_plan_can_detect_and_replace_outfit_taboo():
    headers = auth_headers()
    plan = create_seeded_plan(headers)
    client.put(
        "/profiles/me",
        json=profile_payload(outfit_avoids=["牛仔裤"]),
        headers=headers,
    )

    detected = client.post(
        f"/plans/{plan['id']}/adjust",
        json={"preset": "change_style"},
        headers=headers,
    )
    assert detected.status_code == 200
    assert detected.json()["data"]["taboo_hits"] == ["牛仔裤"]

    replaced = client.post(
        f"/plans/{plan['id']}/adjust",
        json={"preset": "avoid_taboo"},
        headers=headers,
    )

    assert replaced.status_code == 200
    data = replaced.json()["data"]
    assert data["taboo_hits"] == []
    assert "牛仔裤" not in data["plan"]["main_variant"]["outfit"]["bottom"]
    assert data["plan"]["version"] == 3
    assert "已替换命中的穿搭雷区。" in data["warnings"]


def test_adjust_plan_is_scoped_to_owner():
    owner_headers = auth_headers("13800000006")
    other_headers = auth_headers("13800000007")
    plan = create_seeded_plan(owner_headers)

    response = client.post(
        f"/plans/{plan['id']}/adjust",
        json={"preset": "simplify_makeup"},
        headers=other_headers,
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_export_plan_checklist_returns_copyable_text():
    headers = auth_headers()
    plan = create_seeded_plan(headers)

    response = client.post(
        f"/plans/{plan['id']}/checklist/export",
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["plan_id"] == plan["id"]
    assert data["filename"].endswith("-checklist-v1.txt")
    assert f"{plan['title']} 准备清单" in data["text"]
    assert "## 衣服" in data["text"]
    assert "## 妆容用品" in data["text"]
    assert "## 出行前检查" in data["text"]


def test_create_and_read_public_share_link_hides_user_id_and_profile():
    headers = auth_headers()
    plan = create_seeded_plan(headers)

    created = client.post(
        f"/plans/{plan['id']}/share-links",
        headers=headers,
    )

    assert created.status_code == 200
    share_link = created.json()["data"]["share_link"]
    assert share_link["plan_id"] == plan["id"]
    assert share_link["token"].startswith("share-")
    assert "user_id" not in share_link["public_snapshot"]
    assert "expression" not in share_link["public_snapshot"]
    assert share_link["public_snapshot"]["place"]["name"] == "上海 % Arabica 武康路店"

    public = client.get(f"/plans/share-links/{share_link['token']}")
    assert public.status_code == 200
    public_data = public.json()["data"]
    assert public_data["token"] == share_link["token"]
    assert public_data["public_snapshot"]["main_variant"]["poses"]
    assert public_data["public_snapshot"]["main_variant"]["shooting_guide"]["lens"]
    assert public_data["public_snapshot"]["checklist"]["items"]
    assert "user_id" not in public_data["public_snapshot"]


def test_share_and_export_are_scoped_to_owner():
    owner_headers = auth_headers("13800000006")
    other_headers = auth_headers("13800000007")
    plan = create_seeded_plan(owner_headers)

    export_response = client.post(
        f"/plans/{plan['id']}/checklist/export",
        headers=other_headers,
    )
    share_response = client.post(
        f"/plans/{plan['id']}/share-links",
        headers=other_headers,
    )

    assert export_response.status_code == 403
    assert share_response.status_code == 403


def test_public_share_link_handles_missing_token():
    response = client.get("/plans/share-links/missing-token")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "share_link_not_found"


def test_generated_plans_are_listed_as_history_and_can_be_deleted():
    headers = auth_headers()
    first = create_seeded_plan(headers, context_id="context-1")
    second = create_seeded_plan(headers, context_id="context-2")

    listed = client.get("/plans", headers=headers)

    assert listed.status_code == 200
    plans = listed.json()["data"]["plans"]
    assert [plan["id"] for plan in plans] == [second["id"], first["id"]]

    deleted = client.delete(f"/plans/{first['id']}", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["data"] == {"deleted": True, "plan_id": first["id"]}

    listed_after_delete = client.get("/plans", headers=headers)
    assert [plan["id"] for plan in listed_after_delete.json()["data"]["plans"]] == [second["id"]]
    assert client.get(f"/plans/{first['id']}", headers=headers).status_code == 404


def test_favorite_and_unfavorite_plan():
    headers = auth_headers()
    plan = create_seeded_plan(headers)

    favorited = client.post(f"/plans/{plan['id']}/favorite", headers=headers)

    assert favorited.status_code == 200
    data = favorited.json()["data"]
    assert data["favorite"]["plan_id"] == plan["id"]
    assert data["plan"]["id"] == plan["id"]

    duplicate = client.post(f"/plans/{plan['id']}/favorite", headers=headers)
    assert duplicate.status_code == 200
    assert duplicate.json()["data"]["favorite"]["id"] == data["favorite"]["id"]

    favorites = client.get("/plans/favorites", headers=headers)
    assert favorites.status_code == 200
    items = favorites.json()["data"]["items"]
    assert len(items) == 1
    assert items[0]["plan"]["id"] == plan["id"]

    unfavorited = client.delete(f"/plans/{plan['id']}/favorite", headers=headers)
    assert unfavorited.status_code == 200
    assert unfavorited.json()["data"] == {"deleted": True, "plan_id": plan["id"]}
    assert client.get("/plans/favorites", headers=headers).json()["data"]["items"] == []


def test_history_and_favorites_are_scoped_to_current_user():
    owner_headers = auth_headers("13800000006")
    other_headers = auth_headers("13800000007")
    plan = create_seeded_plan(owner_headers)

    assert client.get("/plans", headers=other_headers).json()["data"]["plans"] == []

    favorite_response = client.post(f"/plans/{plan['id']}/favorite", headers=other_headers)
    delete_response = client.delete(f"/plans/{plan['id']}", headers=other_headers)

    assert favorite_response.status_code == 403
    assert delete_response.status_code == 403
