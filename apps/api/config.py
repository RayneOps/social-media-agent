"""Central, validated configuration for the RayneOps Social API.

Every integration has an explicit mode. Nothing silently falls back to a mock:
if a live mode is selected and its credentials are missing, startup fails.
"""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

API_DIR = Path(__file__).resolve().parent
REPO_ROOT = API_DIR.parent.parent

# AI providers known to the codebase. Only ENABLED ones can be selected.
ENABLED_AI_PROVIDERS = {"mock", "nvidia"}
DISABLED_AI_PROVIDERS = {"xai", "grok", "openrouter"}  # kept for future integration

DEV_SECRET_PLACEHOLDER = "dev-only-insecure-secret-change-me"


def _is_placeholder(value: str | None) -> bool:
    if not value:
        return True
    v = value.strip().lower()
    return v.startswith("mock") or v in {"changeme", "change-me", "your-key-here"} or "mock" in v


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(REPO_ROOT / ".env"), str(API_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True,
    )

    # --- Application ---
    APP_ENV: str = "development"  # development | test | production
    APP_SECRET_KEY: str = DEV_SECRET_PLACEHOLDER
    PUBLIC_APP_URL: str = "http://localhost:3200"
    CORS_ORIGINS: str = "http://localhost:3200,http://127.0.0.1:3200"
    SESSION_TTL_HOURS: int = 24 * 7

    # --- Data stores ---
    DATABASE_URL: str = "sqlite:///./rayneops_social_dev.db"
    REDIS_URL: str = "redis://127.0.0.1:6392/0"

    # --- AI ---
    DEFAULT_AI_PROVIDER: str = "mock"
    NVIDIA_API_KEY: str | None = None
    NVIDIA_BASE_URL: str = "https://integrate.api.nvidia.com/v1"
    NVIDIA_MODEL: str | None = None  # deliberately no default: must be a catalog-verified ID
    NVIDIA_TIMEOUT: float = 60.0
    NVIDIA_MAX_TOKENS: int = 1024
    NVIDIA_TEMPERATURE: float = 0.7
    # Catalog chat models (Nemotron 3/3.5, Mistral Large 4) reason by default and can spend the whole
    # token budget before writing a caption. false sends chat_template_kwargs.enable_thinking=false.
    NVIDIA_ENABLE_THINKING: bool = False

    # --- Outbound integrations (mock-only until real adapters exist) ---
    SOCIAL_PUBLISH_MODE: str = "mock"  # mock | live (live is not implemented and is refused)
    EMAIL_MODE: str = "mock"  # mock | brevo
    BREVO_API_KEY: str | None = None
    BREVO_SENDER_EMAIL: str = "noreply@rayneops.dev"
    PAYMENTS_MODE: str = "mock"  # mock | paystack (paystack is not implemented and is refused)
    PAYSTACK_SECRET_KEY: str | None = None
    PAYSTACK_PUBLIC_KEY: str | None = None

    # --- Social OAuth (reserved: no OAuth flow is implemented yet) ---
    LINKEDIN_CLIENT_ID: str | None = None
    LINKEDIN_CLIENT_SECRET: str | None = None
    META_APP_ID: str | None = None
    META_APP_SECRET: str | None = None
    X_CLIENT_ID: str | None = None
    X_CLIENT_SECRET: str | None = None
    GOOGLE_CLIENT_ID: str | None = None
    GOOGLE_CLIENT_SECRET: str | None = None
    ENCRYPTION_KEY: str | None = None  # reserved for encrypting OAuth tokens once OAuth exists

    # --- Reserved / disabled AI providers ---
    XAI_API_KEY: str | None = None
    OPENROUTER_API_KEY: str | None = None

    @field_validator("DEFAULT_AI_PROVIDER", "SOCIAL_PUBLISH_MODE", "EMAIL_MODE", "PAYMENTS_MODE", "APP_ENV")
    @classmethod
    def _lower(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("DATABASE_URL")
    @classmethod
    def _pin_pg_driver(cls, v: str) -> str:
        # SQLAlchemy 2.1 defaults bare postgresql:// to psycopg (v3); this app ships psycopg2-binary.
        for prefix in ("postgresql://", "postgres://"):
            if v.startswith(prefix):
                return "postgresql+psycopg2://" + v[len(prefix):]
        return v

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    @property
    def nvidia_key_configured(self) -> bool:
        return not _is_placeholder(self.NVIDIA_API_KEY)

    @model_validator(mode="after")
    def _validate(self) -> "Settings":
        provider = self.DEFAULT_AI_PROVIDER
        if provider in DISABLED_AI_PROVIDERS:
            raise ValueError(
                f"DEFAULT_AI_PROVIDER='{provider}' is disabled in this build. "
                f"Enabled providers: {sorted(ENABLED_AI_PROVIDERS)}."
            )
        if provider not in ENABLED_AI_PROVIDERS:
            raise ValueError(f"Unknown DEFAULT_AI_PROVIDER='{provider}'. Enabled: {sorted(ENABLED_AI_PROVIDERS)}.")
        if provider == "nvidia":
            if not self.nvidia_key_configured:
                raise ValueError("DEFAULT_AI_PROVIDER=nvidia but NVIDIA_API_KEY is missing or a mock placeholder.")
            if not self.NVIDIA_MODEL:
                raise ValueError(
                    "DEFAULT_AI_PROVIDER=nvidia but NVIDIA_MODEL is empty. "
                    "Pick a model ID from GET https://integrate.api.nvidia.com/v1/models "
                    "(run: python scripts/check_nvidia.py)."
                )

        if self.SOCIAL_PUBLISH_MODE not in {"mock", "live"}:
            raise ValueError("SOCIAL_PUBLISH_MODE must be 'mock' or 'live'.")
        if self.SOCIAL_PUBLISH_MODE == "live":
            raise ValueError("SOCIAL_PUBLISH_MODE=live is not implemented: no real social adapters exist yet.")

        if self.EMAIL_MODE not in {"mock", "brevo"}:
            raise ValueError("EMAIL_MODE must be 'mock' or 'brevo'.")
        if self.EMAIL_MODE == "brevo" and _is_placeholder(self.BREVO_API_KEY):
            raise ValueError("EMAIL_MODE=brevo but BREVO_API_KEY is missing or a mock placeholder.")

        if self.PAYMENTS_MODE not in {"mock", "paystack"}:
            raise ValueError("PAYMENTS_MODE must be 'mock' or 'paystack'.")
        if self.PAYMENTS_MODE == "paystack":
            raise ValueError("PAYMENTS_MODE=paystack is not implemented: checkout has no Paystack integration yet.")

        if self.is_production:
            if self.APP_SECRET_KEY == DEV_SECRET_PLACEHOLDER or len(self.APP_SECRET_KEY) < 32:
                raise ValueError("APP_SECRET_KEY must be a unique value of at least 32 characters in production.")
            if self.DATABASE_URL.startswith("sqlite"):
                raise ValueError("SQLite is not allowed in production; set DATABASE_URL to PostgreSQL.")
            if "*" in self.cors_origins:
                raise ValueError("Wildcard CORS is not allowed in production.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
