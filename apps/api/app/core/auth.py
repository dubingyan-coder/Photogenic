from dataclasses import dataclass

from fastapi import Header

from app.core.errors import AppError
from app.services.auth_service import get_session_by_access_token


@dataclass(frozen=True)
class CurrentUser:
    id: str
    token: str


def get_current_user(authorization: str | None = Header(default=None)) -> CurrentUser:
    if authorization is None:
        raise AppError(code="unauthorized", message="请先登录后再继续操作", status_code=401)

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise AppError(code="unauthorized", message="登录状态无效，请重新登录", status_code=401)

    clean_token = token.strip()
    session = get_session_by_access_token(clean_token)
    return CurrentUser(id=session.user_id if session else "mock-user", token=clean_token)
