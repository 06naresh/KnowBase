"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from cryptography.exceptions import UnsupportedAlgorithm
from cryptography.hazmat.primitives import serialization
from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Environment-driven settings for the backend."""

    model_config = SettingsConfigDict(
        env_file=str(Path(__file__).resolve().parents[4] / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    environment: str = Field(..., alias="ENVIRONMENT")
    log_level: str = Field(..., alias="LOG_LEVEL")
    database_url: str = Field(..., alias="DATABASE_URL")
    test_database_url: str | None = Field(..., alias="TEST_DATABASE_URL")
    cors_origins: str = Field(..., alias="CORS_ORIGINS")

    jwt_private_key: str = Field(..., alias="JWT_PRIVATE_KEY")
    jwt_algorithm: str = Field(..., alias="JWT_ALGORITHM")
    jwt_issuer: str = Field(..., alias="JWT_ISSUER")
    jwt_audience: str = Field(..., alias="JWT_AUDIENCE")
    access_token_expire_minutes: int = Field(..., alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    refresh_token_expire_days: int = Field(..., alias="REFRESH_TOKEN_EXPIRE_DAYS")
    password_reset_expire_minutes: int = Field(
        ..., alias="PASSWORD_RESET_EXPIRE_MINUTES"
    )
    password_reset_base_url: str = Field(..., alias="PASSWORD_RESET_BASE_URL")

    refresh_cookie_name: str = Field(..., alias="REFRESH_COOKIE_NAME")
    csrf_cookie_name: str = Field(..., alias="CSRF_COOKIE_NAME")
    refresh_cookie_secure: bool = Field(..., alias="REFRESH_COOKIE_SECURE")
    refresh_cookie_samesite: str = Field(..., alias="REFRESH_COOKIE_SAMESITE")

    rate_limit_enabled: bool = Field(..., alias="RATE_LIMIT_ENABLED")
    rate_limit_login_account_per_15m: int = Field(..., alias="RATE_LIMIT_LOGIN_ACCOUNT_PER_15M")
    rate_limit_login_ip_per_minute: int = Field(..., alias="RATE_LIMIT_LOGIN_IP_PER_MINUTE")
    rate_limit_password_reset_account_per_hour: int = Field(
        ..., alias="RATE_LIMIT_PASSWORD_RESET_ACCOUNT_PER_HOUR"
    )
    rate_limit_password_reset_ip_per_hour: int = Field(
        ..., alias="RATE_LIMIT_PASSWORD_RESET_IP_PER_HOUR"
    )
    rate_limit_refresh_session_per_minute: int = Field(
        ..., alias="RATE_LIMIT_REFRESH_SESSION_PER_MINUTE"
    )
    rate_limit_ticket_create_user_per_hour: int = Field(
        ..., alias="RATE_LIMIT_TICKET_CREATE_USER_PER_HOUR"
    )
    rate_limit_search_ip_per_minute: int = Field(..., alias="RATE_LIMIT_SEARCH_IP_PER_MINUTE")
    rate_limit_upload_user_per_hour: int = Field(..., alias="RATE_LIMIT_UPLOAD_USER_PER_HOUR")

    smtp_host: str | None = Field(..., alias="SMTP_HOST")
    smtp_port: int = Field(..., alias="SMTP_PORT")
    smtp_username: str | None = Field(..., alias="SMTP_USERNAME")
    smtp_password: SecretStr | None = Field(..., alias="SMTP_PASSWORD")
    smtp_from_email: str = Field(..., alias="SMTP_FROM_EMAIL")
    smtp_use_tls: bool = Field(..., alias="SMTP_USE_TLS")

    @field_validator("database_url")
    @classmethod
    def require_approved_driver(cls, value: str) -> str:
        """Require the approved psycopg driver for every environment."""
        if not value.startswith("postgresql+psycopg://"):
            raise ValueError("DATABASE_URL must use the postgresql+psycopg driver")
        return value

    @field_validator("test_database_url")
    @classmethod
    def reject_production_database_for_tests(cls, value: str | None) -> str | None:
        """Automated tests must never target a production database."""
        if value and "neon.tech" in value.lower():
            raise ValueError("TEST_DATABASE_URL must not point to a production database")
        return value

    @field_validator("cors_origins")
    @classmethod
    def validate_cors_origins(cls, value: str) -> str:
        """Require explicit, well-formed HTTP(S) origins."""
        origins = [origin.strip() for origin in value.split(",") if origin.strip()]
        if not origins:
            raise ValueError("CORS_ORIGINS must contain at least one origin")
        if any(
            not origin.startswith(("http://", "https://"))
            or any(character.isspace() for character in origin)
            for origin in origins
        ):
            raise ValueError("CORS_ORIGINS must contain valid HTTP(S) origins")
        return ",".join(origins)

    @field_validator("jwt_private_key")
    @classmethod
    def normalize_private_key(cls, value: str) -> str:
        """Allow PEM keys stored with escaped newlines in environment files."""
        normalized = value.replace("\\n", "\n").strip()
        if "PRIVATE KEY" not in normalized:
            raise ValueError("JWT_PRIVATE_KEY must be a PEM-encoded private key")
        try:
            serialization.load_pem_private_key(normalized.encode("utf-8"), password=None)
        except (ValueError, TypeError, UnsupportedAlgorithm) as exc:
            raise ValueError(
                "JWT_PRIVATE_KEY is not a valid unencrypted PEM private key"
            ) from exc
        return normalized

    @field_validator("jwt_algorithm")
    @classmethod
    def require_approved_algorithm(cls, value: str) -> str:
        """Only the approved asymmetric signing algorithm is accepted."""
        if value != "RS256":
            raise ValueError("JWT_ALGORITHM must be RS256")
        return value

    @field_validator("refresh_cookie_samesite")
    @classmethod
    def validate_samesite(cls, value: str) -> str:
        """Restrict SameSite to values supported by the cookie policy."""
        normalized = value.lower()
        if normalized not in {"lax", "strict", "none"}:
            raise ValueError("REFRESH_COOKIE_SAMESITE must be lax, strict, or none")
        return normalized

    @field_validator(
        "access_token_expire_minutes",
        "refresh_token_expire_days",
        "password_reset_expire_minutes",
        "rate_limit_login_account_per_15m",
        "rate_limit_login_ip_per_minute",
        "rate_limit_password_reset_account_per_hour",
        "rate_limit_password_reset_ip_per_hour",
        "rate_limit_refresh_session_per_minute",
        "rate_limit_ticket_create_user_per_hour",
        "rate_limit_search_ip_per_minute",
        "rate_limit_upload_user_per_hour",
    )
    @classmethod
    def require_positive_duration(cls, value: int) -> int:
        """Authentication lifetimes must always be positive."""
        if value <= 0:
            raise ValueError("Token lifetimes must be positive")
        return value

    @property
    def allowed_cors_origins(self) -> list[str]:
        """Parse the comma-separated CORS origin list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def model_post_init(self, __context) -> None:
        """Apply production-specific security requirements."""
        if self.environment != "production":
            return
        if not self.refresh_cookie_secure:
            raise ValueError("REFRESH_COOKIE_SECURE must be enabled in production")

        sslmode = parse_qs(urlparse(self.database_url).query).get("sslmode", [""])[0]
        if sslmode.lower() not in {"require", "verify-full"}:
            raise ValueError(
                "DATABASE_URL must include sslmode=require or sslmode=verify-full in production"
            )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
