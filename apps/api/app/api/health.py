from fastapi import APIRouter

from app.core.responses import ApiResponse, ok

router = APIRouter()


@router.get("", response_model=ApiResponse[dict[str, str]])
def health_check() -> ApiResponse[dict[str, str]]:
    return ok({"status": "ok"})
