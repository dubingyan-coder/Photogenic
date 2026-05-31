from app.schemas.plan import ChecklistItem, PlanGenerateRequest, PlanResponse


def generate_mock_plan(payload: PlanGenerateRequest) -> PlanResponse:
    place_name = payload.place.name
    return PlanResponse(
        id="mock-plan-001",
        title=f"{place_name} 出片方案",
        summary="这是 MVP 阶段的 mock 方案。后续会接入规则模板和 AI 生成服务。",
        checklist=[
            ChecklistItem(id="clothes", label="确认主搭配服装", category="衣服"),
            ChecklistItem(id="makeup", label="准备妆容用品", category="妆容"),
            ChecklistItem(id="props", label="准备拍摄道具", category="道具"),
        ],
    )
