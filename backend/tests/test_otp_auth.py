import pytest
from app.services.otp_service import (
    generate_otp_code,
    hash_otp_code,
    normalize_email,
    verify_otp_code_hash,
)
from app.schemas.auth import (
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginInitRequest,
    LoginVerifyRequest,
    RegisterInitRequest,
    RegisterVerifyRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserResponse,
)
import uuid
from datetime import datetime, timezone


def test_generate_and_verify_otp():
    code = generate_otp_code()
    assert len(code) == 6
    assert code.isdigit()

    code_hash = hash_otp_code(code)
    assert isinstance(code_hash, str)
    assert len(code_hash) == 64

    assert verify_otp_code_hash(code, code_hash) is True
    assert verify_otp_code_hash("000000" if code != "000000" else "111111", code_hash) is False


def test_normalize_email():
    assert normalize_email("  TEST@example.COM ") == "test@example.com"


def test_auth_streamlined_schemas():
    g_req = GoogleAuthRequest(id_token="google-token-sample")
    assert g_req.id_token == "google-token-sample"

    reg_init = RegisterInitRequest(
        email="User@Example.com",
        username="dev_sarah",
        password="securePassword123",
    )
    assert reg_init.email == "user@example.com"
    assert reg_init.username == "dev_sarah"

    reg_verify = RegisterVerifyRequest(
        email="user@example.com",
        code="123456",
    )
    assert reg_verify.code == "123456"

    login_init = LoginInitRequest(
        identifier="Dev_Sarah",
        password="password123",
    )
    assert login_init.identifier == "dev_sarah"

    login_verify = LoginVerifyRequest(
        email="user@example.com",
        code="654321",
    )
    assert login_verify.code == "654321"

    forgot_req = ForgotPasswordRequest(email="user@example.com")
    assert forgot_req.email == "user@example.com"

    reset_req = ResetPasswordRequest(email="user@example.com", code="654321", new_password="password123")
    assert reset_req.code == "654321"
    assert reset_req.new_password == "password123"

    user_resp = UserResponse(
        id=uuid.uuid4(),
        username="learner1",
        email="test@example.com",
        display_name="Learner One",
        is_email_verified=True,
        created_at=datetime.now(timezone.utc),
    )
    token_resp = TokenResponse(
        access_token="acc",
        refresh_token="ref",
        user=user_resp,
        is_new_user=True,
    )
    assert token_resp.is_new_user is True
    assert token_resp.user.is_email_verified is True


@pytest.mark.asyncio
async def test_email_provider_functions(monkeypatch):
    from app.services.otp_service import _send_email_brevo, _send_email_smtp, dispatch_email_delivery
    from app.core.config import settings

    # Without BREVO_API_KEY, brevo returns False safely
    monkeypatch.setattr(settings, "BREVO_API_KEY", None)
    result = await _send_email_brevo("test@example.com", "REGISTER", "123456")
    assert result is False

    # Without SMTP credentials, smtp returns False safely
    monkeypatch.setattr(settings, "SMTP_HOST", "")
    monkeypatch.setattr(settings, "SMTP_USER", "")
    result_smtp = _send_email_smtp("test@example.com", "REGISTER", "123456")
    assert result_smtp is False

    # Test dispatch under brevo and smtp settings without throwing exceptions
    monkeypatch.setattr(settings, "EMAIL_PROVIDER", "brevo")
    await dispatch_email_delivery("test@example.com", "REGISTER", "123456")

    monkeypatch.setattr(settings, "EMAIL_PROVIDER", "smtp")
    await dispatch_email_delivery("test@example.com", "REGISTER", "123456")
