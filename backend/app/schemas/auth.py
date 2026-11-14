from datetime import date, datetime
import uuid

from pydantic import Field, field_validator

from app.schemas.common import BaseSchema


class RegisterInitRequest(BaseSchema):
    email: str = Field(
        min_length=5,
        max_length=255,
        pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$",
        description="Valid unique email address",
    )
    username: str = Field(
        min_length=3,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_-]+$",
        description="Unique alphanumeric username (3-50 characters, letters, digits, '-', '_')",
    )
    password: str = Field(
        min_length=8,
        max_length=128,
        description="Password with minimum 8 characters",
    )
    display_name: str | None = Field(
        default=None,
        max_length=64,
        description="Optional display name",
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("username")
    @classmethod
    def normalize_username(cls, v: str) -> str:
        return v.strip().lower()


UserRegisterRequest = RegisterInitRequest


class UserLoginRequest(BaseSchema):
    email_or_username: str = Field(
        min_length=1,
        max_length=255,
        description="Registered email address or username",
    )
    password: str = Field(
        min_length=1,
        max_length=128,
        description="User account password",
    )

    @field_validator("email_or_username")
    @classmethod
    def normalize_identifier(cls, v: str) -> str:
        return v.strip().lower()


class RegisterVerifyRequest(BaseSchema):
    email: str = Field(
        min_length=5,
        max_length=255,
        pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$",
        description="Email address used during registration initialization",
    )
    code: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$",
        description="6-digit verification code",
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class LoginInitRequest(BaseSchema):
    identifier: str = Field(
        min_length=1,
        max_length=255,
        description="Registered email address or username",
    )
    password: str = Field(
        min_length=1,
        max_length=128,
        description="User account password",
    )

    @field_validator("identifier")
    @classmethod
    def normalize_identifier(cls, v: str) -> str:
        return v.strip().lower()


class LoginInitResponse(BaseSchema):
    otp_required: bool = True
    email: str
    message: str = "Verification code sent to your email"


class LoginVerifyRequest(BaseSchema):
    email: str = Field(
        min_length=5,
        max_length=255,
        pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$",
        description="Account email address",
    )
    code: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$",
        description="6-digit login 2FA verification code",
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class GoogleAuthRequest(BaseSchema):
    id_token: str = Field(
        min_length=1,
        description="Google OAuth2 ID Token credential",
    )


class ForgotPasswordRequest(BaseSchema):
    email: str = Field(
        min_length=5,
        max_length=255,
        pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$",
        description="Registered email address",
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class ResetPasswordRequest(BaseSchema):
    email: str = Field(
        min_length=5,
        max_length=255,
        pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$",
        description="Registered email address",
    )
    code: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$",
        description="6-digit numeric reset verification code",
    )
    new_password: str = Field(
        min_length=8,
        max_length=128,
        description="New account password (min 8 characters)",
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class TokenRefreshRequest(BaseSchema):
    refresh_token: str = Field(
        min_length=1,
        description="Valid signed JWT refresh token",
    )


class UserResponse(BaseSchema):
    id: uuid.UUID
    username: str
    email: str
    display_name: str
    bio: str = ""
    avatar_url: str | None = None
    current_streak: int = 0
    longest_streak: int = 0
    last_active_date: date | None = None
    is_email_verified: bool = False
    created_at: datetime


class TokenResponse(BaseSchema):
    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"
    user: UserResponse | None = None
    is_new_user: bool = False


class MessageResponse(BaseSchema):
    message: str
    expires_in: int | None = None
