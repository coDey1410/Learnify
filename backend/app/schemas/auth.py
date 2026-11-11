import uuid
from datetime import date, datetime

from pydantic import Field, field_validator

from app.schemas.common import BaseSchema


class UserRegisterRequest(BaseSchema):
    username: str = Field(
        min_length=3,
        max_length=32,
        pattern=r"^[a-zA-Z0-9_-]+$",
        description="Unique alphanumeric username (3-32 characters, letters, digits, '-', '_')",
    )
    email: str = Field(
        min_length=5,
        max_length=255,
        pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$",
        description="Valid unique email address",
    )
    password: str = Field(
        min_length=8,
        max_length=128,
        description="Raw password with minimum 8 characters",
    )
    display_name: str = Field(
        min_length=1,
        max_length=64,
        description="User public display name",
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("username")
    @classmethod
    def normalize_username(cls, v: str) -> str:
        return v.strip().lower()


class UserLoginRequest(BaseSchema):
    email_or_username: str = Field(
        min_length=1,
        max_length=255,
        description="Either registered email address or username",
    )
    password: str = Field(
        min_length=1,
        max_length=128,
        description="User account password",
    )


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
    created_at: datetime


class TokenResponse(BaseSchema):
    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"
    user: UserResponse | None = None
