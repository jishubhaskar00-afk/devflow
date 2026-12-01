from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]
ROOT_DIR = BASE_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(ROOT_DIR / ".env"), str(BASE_DIR / ".env")),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    APP_NAME: str = "DevFlow"
    APP_ENV: str = "development"
    DEBUG: bool = True
    FRONTEND_URL: str = "http://localhost:3000"
    BACKEND_URL: str = "http://localhost:8000"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    SECRET_KEY: str = "devflow-local-development-secret-key-change-in-production-0123456789"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    REFRESH_TOKEN_REMEMBER_DAYS: int = 30
    TOKEN_ENCRYPTION_KEY: str = "change-me-generate-a-valid-fernet-key-before-production="

    DATABASE_URL: str = "postgresql+psycopg://devflow:devflow_dev_password@localhost:5432/devflow"
    REDIS_URL: str = "redis://localhost:6379/0"

    GITHUB_CLIENT_ID: str = ""
    GITHUB_CLIENT_SECRET: str = ""
    GITHUB_OAUTH_REDIRECT_URI: str = "http://localhost:3000/auth/github/callback"
    GITHUB_WEBHOOK_SECRET: str = ""

    AI_PROVIDER: str = "gemini"
    GEMINI_API_KEY: str = ""
    OPENAI_API_KEY: str = ""

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAIL_FROM: str = "DevFlow <noreply@devflow.local>"
    EMAIL_VERIFICATION_REQUIRED: bool = False

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _clean_cors(cls, v: object) -> str:
        return str(v or "http://localhost:3000")

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [item.strip() for item in self.CORS_ORIGINS.split(",") if item.strip()]
        if self.FRONTEND_URL and self.FRONTEND_URL not in origins:
            origins.append(self.FRONTEND_URL)
        return origins

    @property
    def is_github_oauth_configured(self) -> bool:
        placeholders = {"", "your-github-oauth-client-id", "your-github-oauth-client-secret"}
        return (
            self.GITHUB_CLIENT_ID.strip() not in placeholders
            and self.GITHUB_CLIENT_SECRET.strip() not in placeholders
        )

    @property
    def is_smtp_configured(self) -> bool:
        placeholders = {"", "smtp.example.com", "your-smtp-password"}
        return (
            self.SMTP_HOST.strip() not in placeholders
            and self.SMTP_USER.strip() != ""
            and self.SMTP_PASSWORD.strip() not in placeholders
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
