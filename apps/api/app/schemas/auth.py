from typing import Literal

from pydantic import BaseModel, Field

LoginChannel = Literal["phone", "email"]


class VerificationCodeRequest(BaseModel):
    channel: LoginChannel
    account: str = Field(min_length=3, max_length=100)


class VerificationCodeResponse(BaseModel):
    channel: LoginChannel
    account: str
    expires_in_seconds: int
    retry_after_seconds: int
    mock_code: str


class LoginVerifyRequest(BaseModel):
    channel: LoginChannel
    account: str = Field(min_length=3, max_length=100)
    code: str = Field(min_length=4, max_length=8)


class UserSession(BaseModel):
    user_id: str
    channel: LoginChannel
    account: str
    token: str
    refresh_token: str
    expires_in_seconds: int


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=1)
