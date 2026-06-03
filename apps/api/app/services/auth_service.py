import re
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.core.errors import AppError
from app.schemas.auth import LoginChannel, UserSession, VerificationCodeResponse

MOCK_CODE = "123456"
CODE_TTL_SECONDS = 300
RESEND_COOLDOWN_SECONDS = 60
SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

_codes: dict[str, datetime] = {}
_last_sent_at: dict[str, datetime] = {}
_refresh_tokens: dict[str, UserSession] = {}
_access_tokens: dict[str, UserSession] = {}


def _key(channel: LoginChannel, account: str) -> str:
    return f"{channel}:{account.strip().lower()}"


def _validate_account(channel: LoginChannel, account: str) -> str:
    value = account.strip()
    if channel == "phone":
        if not re.fullmatch(r"1\d{10}", value):
            raise AppError(code="invalid_phone", message="请输入 11 位中国大陆手机号", status_code=422)
        return value

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
        raise AppError(code="invalid_email", message="请输入有效邮箱地址", status_code=422)
    return value.lower()


def send_verification_code(channel: LoginChannel, account: str) -> VerificationCodeResponse:
    normalized_account = _validate_account(channel, account)
    key = _key(channel, normalized_account)
    now = datetime.now(UTC)
    last_sent = _last_sent_at.get(key)

    if last_sent is not None:
        elapsed = (now - last_sent).total_seconds()
        if elapsed < RESEND_COOLDOWN_SECONDS:
            raise AppError(
                code="code_rate_limited",
                message="验证码发送过于频繁，请稍后再试",
                status_code=429,
            )

    _codes[key] = now + timedelta(seconds=CODE_TTL_SECONDS)
    _last_sent_at[key] = now
    return VerificationCodeResponse(
        channel=channel,
        account=normalized_account,
        expires_in_seconds=CODE_TTL_SECONDS,
        retry_after_seconds=RESEND_COOLDOWN_SECONDS,
        mock_code=MOCK_CODE,
    )


def verify_code(channel: LoginChannel, account: str, code: str) -> UserSession:
    normalized_account = _validate_account(channel, account)
    key = _key(channel, normalized_account)
    expires_at = _codes.get(key)

    if expires_at is None or expires_at < datetime.now(UTC):
        raise AppError(code="code_expired", message="验证码已过期，请重新获取", status_code=400)
    if code != MOCK_CODE:
        raise AppError(code="invalid_code", message="验证码错误，请重新输入", status_code=400)

    session = UserSession(
        user_id=f"mock-{channel}-{abs(hash(normalized_account))}",
        channel=channel,
        account=normalized_account,
        token=f"access-{uuid4()}",
        refresh_token=f"refresh-{uuid4()}",
        expires_in_seconds=SESSION_TTL_SECONDS,
    )
    _refresh_tokens[session.refresh_token] = session
    _access_tokens[session.token] = session
    return session


def refresh_session(refresh_token: str) -> UserSession:
    existing = _refresh_tokens.get(refresh_token)
    if existing is None:
        raise AppError(code="invalid_refresh_token", message="登录状态已失效，请重新登录", status_code=401)

    refreshed = existing.model_copy(
        update={"token": f"access-{uuid4()}", "refresh_token": f"refresh-{uuid4()}"}
    )
    _refresh_tokens.pop(refresh_token, None)
    _access_tokens.pop(existing.token, None)
    _refresh_tokens[refreshed.refresh_token] = refreshed
    _access_tokens[refreshed.token] = refreshed
    return refreshed


def revoke_session(refresh_token: str) -> None:
    existing = _refresh_tokens.pop(refresh_token, None)
    if existing is not None:
        _access_tokens.pop(existing.token, None)


def get_session_by_access_token(token: str) -> UserSession | None:
    return _access_tokens.get(token)


def reset_auth_state() -> None:
    _codes.clear()
    _last_sent_at.clear()
    _refresh_tokens.clear()
    _access_tokens.clear()
