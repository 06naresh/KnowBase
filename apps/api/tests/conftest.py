"""Shared backend test configuration."""

import os

# Settings are loaded at import time; tests must never target a production database.
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://test_user:test_password@localhost:5432/knowbase_test",
)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    """Provide an HTTPX-compatible client for the FastAPI app."""
    with TestClient(app) as test_client:
        yield test_client
