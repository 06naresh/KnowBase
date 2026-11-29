"""Shared backend test configuration."""

import os
from pathlib import Path

from dotenv import load_dotenv

# Load the local development environment before settings are imported.
load_dotenv(Path(__file__).resolve().parents[3] / ".env")

required_environment_variables = (
    "ENVIRONMENT",
    "LOG_LEVEL",
    "DATABASE_URL",
    "TEST_DATABASE_URL",
    "CORS_ORIGINS",
    "JWT_PRIVATE_KEY",
    "JWT_ALGORITHM",
    "JWT_ISSUER",
    "JWT_AUDIENCE",
    "ACCESS_TOKEN_EXPIRE_MINUTES",
    "REFRESH_TOKEN_EXPIRE_DAYS",
    "PASSWORD_RESET_EXPIRE_MINUTES",
    "PASSWORD_RESET_BASE_URL",
    "REFRESH_COOKIE_NAME",
    "CSRF_COOKIE_NAME",
    "REFRESH_COOKIE_SECURE",
    "REFRESH_COOKIE_SAMESITE",
    "RATE_LIMIT_ENABLED",
    "RATE_LIMIT_LOGIN_ACCOUNT_PER_15M",
    "RATE_LIMIT_LOGIN_IP_PER_MINUTE",
    "RATE_LIMIT_PASSWORD_RESET_ACCOUNT_PER_HOUR",
    "RATE_LIMIT_PASSWORD_RESET_IP_PER_HOUR",
    "RATE_LIMIT_REFRESH_SESSION_PER_MINUTE",
    "RATE_LIMIT_TICKET_CREATE_USER_PER_HOUR",
    "RATE_LIMIT_SEARCH_IP_PER_MINUTE",
    "RATE_LIMIT_UPLOAD_USER_PER_HOUR",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USERNAME",
    "SMTP_PASSWORD",
    "SMTP_FROM_EMAIL",
    "SMTP_USE_TLS",
)
missing = [
    name for name in required_environment_variables if name not in os.environ
]
if missing:
    raise RuntimeError(
        "Missing required environment variables: " + ", ".join(missing)
    )

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    """Provide an HTTPX-compatible client for the FastAPI app."""
    with TestClient(app) as test_client:
        yield test_client
