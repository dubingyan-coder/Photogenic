from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiError(BaseModel):
    code: str
    message: str
    details: Any | None = None


class ApiResponse(BaseModel, Generic[T]):
    data: T | None = None
    error: ApiError | None = None
    request_id: str | None = Field(default=None)


def ok(data: T, request_id: str | None = None) -> ApiResponse[T]:
    return ApiResponse(data=data, request_id=request_id)
