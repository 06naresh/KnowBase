"""Tests for environment configuration safeguards."""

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
        )
