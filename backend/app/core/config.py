import json
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(BACKEND_DIR / ".env"), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True,
    )

    # Application
    PROJECT_NAME: str = "LearnLog API"
    VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    @field_validator("DEBUG", mode="before")
    @classmethod
    def assemble_debug(cls, v: object) -> bool:
        if isinstance(v, str):
            return v.lower() in ("true", "1", "yes", "debug")
        return bool(v)

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/learnlog"
    DIRECT_URL: str | None = None

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def assemble_database_url(cls, v: str) -> str:
        if isinstance(v, str):
            if v.startswith("postgres://"):
                return "postgresql+asyncpg://" + v[len("postgres://"):]
            if v.startswith("postgresql://") and not v.startswith("postgresql+asyncpg://"):
                return "postgresql+asyncpg://" + v[len("postgresql://"):]
        return v

    @field_validator("DIRECT_URL", mode="before")
    @classmethod
    def assemble_direct_url(cls, v: str | None) -> str | None:
        if isinstance(v, str) and v:
            if v.startswith("postgres://"):
                return "postgresql+asyncpg://" + v[len("postgres://"):]
            if v.startswith("postgresql://") and not v.startswith("postgresql+asyncpg://"):
                return "postgresql+asyncpg://" + v[len("postgresql://"):]
        return v

    # Security & JWT
    SECRET_KEY: str = "dev-secret-key-change-in-production-learnlog-2026-super-secure"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Authentication & Email OTP Provider Configuration
    GOOGLE_CLIENT_ID: str = ""
    # Options: "brevo" (HTTP API on port 443 - works on Render Free Tier) or "smtp" (Standard SMTP)
    EMAIL_PROVIDER: str = "brevo"
    BREVO_API_KEY: str | None = None
    BREVO_SENDER_EMAIL: str | None = "learnifiedbyud@gmail.com"
    BREVO_SENDER_NAME: str = "Learnify"

    # Original SMTP Settings (Gmail / Custom SMTP on port 587 / 465)
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    AUTH_DEV_LOG_OTP: bool = True

    # AI Model API Keys & Configuration
    GEMINI_API_KEY: str | None = None
    OPENAI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-3.5-flash"

    # CORS
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:8080",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: str | list[str]) -> list[str]:
        origins: list[str] = []
        if isinstance(v, str):
            if v.startswith("[") and v.endswith("]"):
                origins = json.loads(v)
            else:
                origins = [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            origins = list(v)

        # Ensure localhost:3000 web dev origins are permitted
        for dev_origin in ["http://localhost:3000", "http://127.0.0.1:3000"]:
            if dev_origin not in origins:
                origins.append(dev_origin)
        return origins


settings = Settings()

