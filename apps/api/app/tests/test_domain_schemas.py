from datetime import UTC, datetime

from app.schemas.domain import (
    AnalyticsEvent,
    Checklist,
    ChecklistItem,
    Favorite,
    HairPlan,
    MakeupPlan,
    OutfitPlan,
    PhotoGoal,
    Place,
    Plan,
    PlanVariant,
    PosePlan,
    PublicPlanSnapshot,
    SessionWardrobeItem,
    ShareLink,
    ShootingGuide,
    User,
    UserProfile,
)


def test_core_domain_models_validate_required_mvp_fields():
    now = datetime.now(UTC)
    place = Place(
        id="place-1",
        name="测试咖啡店",
        address="上海市测试路 1 号",
        opening_hours="10:00-22:00",
        dominant_colors=["白色", "木色"],
        indoor_outdoor="indoor",
        photo_spots=["窗边座位"],
    )
    outfit = OutfitPlan(
        top="白衬衫",
        bottom="直筒牛仔裤",
        shoes="低跟乐福鞋",
        bag="小号腋下包",
    )
    makeup = MakeupPlan(style="清透低饱和", steps=["薄底妆", "豆沙色唇妆"])
    hair = HairPlan(style="低马尾", change_suggestions=["保留当前发色"])
    pose = PosePlan(
        id="pose-1",
        camera_position="窗边 45 度",
        action="侧身看向窗外",
        hands_and_feet="一手扶杯，一脚向前",
        expression="自然微笑",
        gaze="看向窗外光源",
        composition="人物放在右三分线",
    )
    guide = ShootingGuide(
        lens="2x",
        orientation="竖构图",
        distance="1.5 米",
        angle="略低机位",
        burst_advice="每组连拍 5 张",
    )
    variant = PlanVariant(
        id="variant-main",
        title="主推方案",
        style_summary="干净、松弛、适合咖啡店自然光",
        outfit=outfit,
        makeup=makeup,
        hair=hair,
        poses=[pose],
        shooting_guide=guide,
    )
    checklist = Checklist(
        items=[
            ChecklistItem(id="item-1", label="白衬衫", category="clothes"),
            ChecklistItem(id="item-2", label="补妆口红", category="makeup"),
        ]
    )
    plan = Plan(
        id="plan-1",
        user_id="user-1",
        title="测试咖啡店出片方案",
        place=place,
        photo_goal=PhotoGoal(presets=["松弛", "显瘦"]),
        wardrobe_items=[
            SessionWardrobeItem(id="wardrobe-1", category="top", name="白衬衫", is_custom=False)
        ],
        summary="围绕自然光和干净配色生成方案。",
        main_variant=variant,
        checklist=checklist,
        created_at=now,
        updated_at=now,
    )

    user = User(
        id="user-1",
        login_methods=["phone", "email"],
        phone="13800000000",
        email="test@example.com",
        created_at=now,
        updated_at=now,
    )
    profile = UserProfile(
        id="profile-1",
        user_id=user.id,
        expression="女性化",
        age_range="18-24",
        height="165",
        body_type="标准",
        skin_tone="中性一白",
        face_shape="鹅蛋脸",
        hair_length="锁骨发",
        hair_color="黑茶色",
        exposure_preference="低",
        makeup_skill="日常熟练",
        region_season="上海春季",
        privacy_consent=True,
        created_at=now,
        updated_at=now,
    )
    favorite = Favorite(id="fav-1", user_id=user.id, plan_id=plan.id, created_at=now)
    public_snapshot = PublicPlanSnapshot(**plan.model_dump(exclude={"user_id"}))
    share_link = ShareLink(
        id="share-1",
        plan_id=plan.id,
        token="share-token",
        public_snapshot=public_snapshot,
        created_at=now,
    )
    event = AnalyticsEvent(
        id="event-1",
        user_id=user.id,
        name="plan_generation_succeeded",
        properties={"plan_id": plan.id},
        occurred_at=now,
    )

    assert profile.privacy_consent is True
    assert favorite.plan_id == plan.id
    assert share_link.public_snapshot.title == plan.title
    assert event.properties["plan_id"] == plan.id
