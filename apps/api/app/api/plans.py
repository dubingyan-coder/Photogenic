from fastapi import APIRouter

from app.schemas.plan import PlanGenerateRequest, PlanResponse
from app.services.plan_service import generate_mock_plan

router = APIRouter()


@router.post("/generate", response_model=PlanResponse)
def generate_plan(payload: PlanGenerateRequest) -> PlanResponse:
    return generate_mock_plan(payload)
