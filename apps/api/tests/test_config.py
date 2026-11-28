"""Tests for environment configuration safeguards."""

import os

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_cors_origins_are_parsed() -> None:
    settings = Settings(
        DATABASE_URL="postgresql+psycopg://user:password@localhost:5432/knowbase",
        CORS_ORIGINS="http://localhost:5173, http://localhost:3000",
    )

    assert settings.allowed_cors_origins == [
        "http://localhost:5173",
        "http://localhost:3000",
    ]


def test_test_database_url_rejects_production_database() -> None:
    with pytest.raises(ValidationError):
        Settings(
            DATABASE_URL="postgresql+psycopg://user:password@localhost:5432/knowbase",
            TEST_DATABASE_URL="postgresql+psycopg://user:password@ep-example.neon.tech/knowbase",
            JWT_PRIVATE_KEY=os.environ["JWT_PRIVATE_KEY"],
        )


def test_only_rs256_is_accepted() -> None:
    with pytest.raises(ValidationError):
        Settings(
            DATABASE_URL="postgresql+psycopg://user:password@localhost:5432/knowbase",
            JWT_PRIVATE_KEY=os.environ["JWT_PRIVATE_KEY"],
            JWT_ALGORITHM="HS256",
        )


def test_non_pem_jwt_key_is_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(
            DATABASE_URL="postgresql+psycopg://user:password@localhost:5432/knowbase",
            JWT_PRIVATE_KEY="not-a-private-key",
        )


def test_production_requires_secure_refresh_cookie() -> None:
    with pytest.raises(ValidationError):
        Settings(
            DATABASE_URL="postgresql+psycopg://user:password@localhost:5432/knowbase",
            JWT_PRIVATE_KEY=os.environ["JWT_PRIVATE_KEY"],
            ENVIRONMENT="production",
            REFRESH_COOKIE_SECURE=False,
        )
