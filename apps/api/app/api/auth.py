from fastapi import APIRouter

from app.core.responses import ApiResponse, ok
from app.schemas.auth import (
    LoginVerifyRequest,
    RefreshTokenRequest,
    UserSession,
    VerificationCodeRequest,
    VerificationCodeResponse,
)
from app.services.auth_service import (
    refresh_session,
    revoke_session,
    send_verification_code,
    verify_code,
)

router = APIRouter()


@router.post("/code", response_model=ApiResponse[VerificationCodeResponse])
def request_verification_code(
    payload: VerificationCodeRequest,
) -> ApiResponse[VerificationCodeResponse]:
    return ok(send_verification_code(payload.channel, payload.account))


@router.post("/verify", response_model=ApiResponse[UserSession])
def verify_login_code(payload: LoginVerifyRequest) -> ApiResponse[UserSession]:
    return ok(verify_code(payload.channel, payload.account, payload.code))


@router.post("/refresh", response_model=ApiResponse[UserSession])
def refresh_login_session(payload: RefreshTokenRequest) -> ApiResponse[UserSession]:
    return ok(refresh_session(payload.refresh_token))


@router.post("/logout", response_model=ApiResponse[dict[str, bool]])
def logout(payload: RefreshTokenRequest) -> ApiResponse[dict[str, bool]]:
    revoke_session(payload.refresh_token)
    return ok({"ok": True})
