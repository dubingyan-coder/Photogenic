from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.responses import ApiError, ApiResponse


class AppError(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code


def _request_id(request: Request) -> str | None:
    return getattr(request.state, "request_id", None)


async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    body = ApiResponse(
        error=ApiError(code=exc.code, message=exc.message),
        request_id=_request_id(request),
    )
    return JSONResponse(status_code=exc.status_code, content=body.model_dump())


async def validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    body = ApiResponse(
        error=ApiError(code="validation_error", message="请求参数不符合要求", details=exc.errors()),
        request_id=_request_id(request),
    )
    return JSONResponse(status_code=422, content=body.model_dump())


async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    body = ApiResponse(
        error=ApiError(code="internal_error", message="服务暂时不可用，请稍后重试"),
        request_id=_request_id(request),
    )
    return JSONResponse(status_code=500, content=body.model_dump())
