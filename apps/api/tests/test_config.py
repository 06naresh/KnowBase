"""Tests for environment configuration safeguards."""

import os

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def settings_values(**overrides: object) -> dict[str, object]:
    """Provide explicit configuration values because no code defaults exist."""
    values: dict[str, object] = {
        "ENVIRONMENT": "local",
        "LOG_LEVEL": "INFO",
        "DATABASE_URL": "postgresql+psycopg://user:password@localhost:5432/knowbase",
        "TEST_DATABASE_URL": "",
        "CORS_ORIGINS": "http://localhost:5173, http://localhost:3000",
        "JWT_PRIVATE_KEY": os.environ["JWT_PRIVATE_KEY"],
        "JWT_ALGORITHM": "RS256",
        "JWT_ISSUER": "knowbase-api",
        "JWT_AUDIENCE": "knowbase-web",
        "ACCESS_TOKEN_EXPIRE_MINUTES": 15,
        "REFRESH_TOKEN_EXPIRE_DAYS": 7,
        "PASSWORD_RESET_EXPIRE_MINUTES": 30,
        "PASSWORD_RESET_BASE_URL": "http://localhost:5173/reset-password",
        "REFRESH_COOKIE_NAME": "knowbase_refresh",
        "CSRF_COOKIE_NAME": "knowbase_csrf",
        "REFRESH_COOKIE_SECURE": False,
        "REFRESH_COOKIE_SAMESITE": "lax",
        "SMTP_HOST": "",
        "SMTP_PORT": 587,
        "SMTP_USERNAME": "",
        "SMTP_PASSWORD": "",
        "SMTP_FROM_EMAIL": "no-reply@knowbase.local",
        "SMTP_USE_TLS": True,
    }
    values.update(overrides)
    return values


def build_settings(**overrides: object) -> Settings:
    return Settings(_env_file=None, **settings_values(**overrides))


def test_cors_origins_are_parsed() -> None:
    settings = build_settings()

    assert settings.allowed_cors_origins == [
        "http://localhost:5173",
        "http://localhost:3000",
    ]


def test_cors_origins_are_required(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    values = settings_values()
    del values["CORS_ORIGINS"]

    with pytest.raises(ValidationError):
        Settings(_env_file=None, **values)


def test_malformed_cors_origins_are_rejected() -> None:
    with pytest.raises(ValidationError):
        build_settings(
            CORS_ORIGINS=(
                "http://localhost:5173\nJWT_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----"
            )
        )


def test_test_database_url_rejects_production_database() -> None:
    with pytest.raises(ValidationError):
        build_settings(
            TEST_DATABASE_URL=(
                "postgresql+psycopg://user:password@ep-example.neon.tech/knowbase"
            )
        )


def test_database_url_requires_psycopg_driver() -> None:
    with pytest.raises(ValidationError):
        build_settings(DATABASE_URL="postgresql://user:password@localhost:5432/knowbase")


def test_production_requires_tls_database_url() -> None:
    with pytest.raises(ValidationError):
        build_settings(
            ENVIRONMENT="production",
            DATABASE_URL="postgresql+psycopg://user:password@localhost:5432/knowbase",
            REFRESH_COOKIE_SECURE=True,
        )


def test_production_accepts_neon_pooled_database_url() -> None:
    settings = build_settings(
        ENVIRONMENT="production",
        DATABASE_URL=(
            "postgresql+psycopg://user:password@ep-example-pooler.us-east-2.aws.neon.tech/"
            "knowbase?sslmode=require&channel_binding=require"
        ),
        REFRESH_COOKIE_SECURE=True,
    )

    assert settings.environment == "production"


def test_only_rs256_is_accepted() -> None:
    with pytest.raises(ValidationError):
        build_settings(JWT_ALGORITHM="HS256")


def test_non_pem_jwt_key_is_rejected() -> None:
    with pytest.raises(ValidationError):
        build_settings(JWT_PRIVATE_KEY="not-a-private-key")


def test_corrupted_pem_jwt_key_is_rejected() -> None:
    """A truncated or damaged PEM body must fail at startup, not on login."""
    with pytest.raises(ValidationError, match="not a valid unencrypted PEM private key"):
        build_settings(
            JWT_PRIVATE_KEY=(
                "-----BEGIN PRIVATE KEY-----\nnot-valid-base64!\n-----END PRIVATE KEY-----"
            )
        )


def test_production_requires_secure_refresh_cookie() -> None:
    with pytest.raises(ValidationError):
        build_settings(ENVIRONMENT="production", REFRESH_COOKIE_SECURE=False)
