"""Shared backend test configuration."""

import os
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from dotenv import load_dotenv

# Load the local development environment before settings are imported.
load_dotenv(Path(__file__).resolve().parents[3] / ".env")

# Fallback only applies when no local environment file is present.
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://test_user:test_password@localhost:5432/knowbase_test",
)

if not os.environ.get("JWT_PRIVATE_KEY"):
    generated_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    os.environ["JWT_PRIVATE_KEY"] = generated_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    ).decode("utf-8").replace("\n", "\\n")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    """Provide an HTTPX-compatible client for the FastAPI app."""
    with TestClient(app) as test_client:
        yield test_client
