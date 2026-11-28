"""Password, JWT, refresh-token, and CSRF token utilities."""

import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from cryptography.hazmat.primitives import serialization

from app.core.config import Settings

_password_hasher = PasswordHasher(
    time_cost=2,
    memory_cost=19_456,
    parallelism=1,
    hash_len=32,
    salt_len=16,
)


def hash_password(password: str) -> str:
    """Hash a password with Argon2id using a unique salt."""
    return _password_hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    """Verify a password without exposing hashing failures to callers."""
    try:
        return _password_hasher.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def hash_token(token: str) -> str:
    """Return the SHA-256 digest used for server-side token storage."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def generate_refresh_token() -> str:
    """Generate a cryptographically secure refresh token."""
    return secrets.token_urlsafe(48)


def generate_reset_token() -> str:
    """Generate a cryptographically secure single-use reset token."""
    return secrets.token_urlsafe(48)


@lru_cache(maxsize=4)
def _public_key_pem(private_key_pem: str) -> bytes:
    private_key = serialization.load_pem_private_key(
        private_key_pem.encode("utf-8"), password=None
    )
    return private_key.public_key().public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )


def _token_payload(
    settings: Settings,
    token_type: str,
    expires_at: datetime,
    subject: str,
    claims: dict[str, Any],
) -> dict[str, Any]:
    now = datetime.now(UTC)
    return {
        "sub": subject,
        "typ": token_type,
        "iat": now,
        "nbf": now,
        "exp": expires_at,
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "jti": str(uuid.uuid4()),
        **claims,
    }


def create_access_token(
    settings: Settings,
    user_id: uuid.UUID,
    session_id: uuid.UUID,
    role: str,
) -> tuple[str, int]:
    """Create a short-lived RS256 access token and its lifetime in seconds."""
    expires_in = settings.access_token_expire_minutes * 60
    expires_at = datetime.now(UTC) + timedelta(seconds=expires_in)
    payload = _token_payload(
        settings,
        "access",
        expires_at,
        str(user_id),
        {"sid": str(session_id), "role": role},
    )
    return (
        jwt.encode(payload, settings.jwt_private_key, algorithm=settings.jwt_algorithm),
        expires_in,
    )


def create_csrf_token(settings: Settings, session_id: uuid.UUID) -> str:
    """Create a signed, session-bound double-submit CSRF token."""
    expires_at = datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days)
    payload = _token_payload(
        settings, "csrf", expires_at, str(session_id), {"sid": str(session_id)}
    )
    return jwt.encode(payload, settings.jwt_private_key, algorithm=settings.jwt_algorithm)


def decode_token(
    settings: Settings, token: str, expected_type: str
) -> dict[str, Any]:
    """Decode and strictly validate a signed KnowBase token."""
    payload = jwt.decode(
        token,
        _public_key_pem(settings.jwt_private_key),
        algorithms=[settings.jwt_algorithm],
        audience=settings.jwt_audience,
        issuer=settings.jwt_issuer,
        options={"require": ["exp", "iat", "sub", "typ", "jti"]},
    )
    if payload.get("typ") != expected_type:
        raise jwt.InvalidTokenError("Unexpected token type")
    return payload


def verify_csrf_token(
    settings: Settings, token: str | None, session_id: uuid.UUID
) -> bool:
    """Verify a signed, session-bound CSRF token."""
    if not token:
        return False
    try:
        payload = decode_token(settings, token, "csrf")
    except (jwt.PyJWTError, ValueError):
        return False
    return payload.get("sid") == str(session_id)


def sanitize_device_summary(user_agent: str | None) -> str | None:
    """Store a bounded, single-line device summary; never store raw tokens."""
    if not user_agent:
        return None
    return " ".join(user_agent.split())[:255] or None
