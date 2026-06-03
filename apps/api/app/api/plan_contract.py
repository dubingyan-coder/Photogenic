from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, get_current_user
from app.core.responses import ApiResponse, ok
from app.services.plan_contract_service import (
    build_general_plan_template,
    get_plan_rules,
    get_plan_schema,
)

router = APIRouter()


@router.get("/schema", response_model=ApiResponse[dict])
def read_plan_schema(current_user: CurrentUser = Depends(get_current_user)) -> ApiResponse[dict]:
    _ = current_user
    return ok(get_plan_schema())


@router.get("/rules", response_model=ApiResponse[dict])
def read_plan_rules(current_user: CurrentUser = Depends(get_current_user)) -> ApiResponse[dict]:
    _ = current_user
    return ok(get_plan_rules())


@router.get("/template", response_model=ApiResponse[dict])
def read_general_plan_template(current_user: CurrentUser = Depends(get_current_user)) -> ApiResponse[dict]:
    _ = current_user
    return ok(build_general_plan_template().model_dump(mode="json"))
