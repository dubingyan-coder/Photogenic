import pytest

from app.core.auth import get_current_user
from app.core.errors import AppError


def test_get_current_user_accepts_bearer_token():
    user = get_current_user("Bearer test-token")
    assert user.id == "mock-user"
    assert user.token == "test-token"


def test_get_current_user_rejects_missing_token():
    with pytest.raises(AppError) as error:
        get_current_user(None)
    assert error.value.status_code == 401
