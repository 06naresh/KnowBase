"""Shared PostgreSQL-backed request rate limiting."""

import hashlib
import logging
import uuid
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from fastapi import Request
from fastapi.responses import JSONResponse, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.errors import ErrorCode
from app.core.security import decode_token
from app.db.session import SessionLocal, get_db

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class RateLimitRule:
    """One scope, limit, and fixed-window duration for a request."""

    scope: str
    identifier: str
    limit: int
    window_seconds: int


def hash_identifier(identifier: str) -> str:
    """Store a digest instead of a raw IP, email, or refresh token."""
    return hashlib.sha256(identifier.encode("utf-8")).hexdigest()


def _bucket_start(now: datetime, window_seconds: int) -> datetime:
    """Return the start of the current fixed window."""
    seconds = int(now.timestamp() // window_seconds) * window_seconds
    return datetime.fromtimestamp(seconds, tz=UTC)


def consume_rate_limit(db: Session, rule: RateLimitRule) -> int | None:
    """Atomically increment a counter and return retry seconds when blocked."""
    now = datetime.now(UTC)
    window_start = _bucket_start(now, rule.window_seconds)
    statement = text(
        """
        INSERT INTO rate_limit_counters
            (id, scope, identifier_hash, window_start, count, created_at, updated_at)
        VALUES
            (:id, :scope, :identifier_hash, :window_start, 1, :now, :now)
        ON CONFLICT (scope, identifier_hash, window_start)
        DO UPDATE SET
            count = rate_limit_counters.count + 1,
            updated_at = :now
        RETURNING count
        """
    )
    count = int(
        db.scalar(
            statement,
            {
                "id": uuid.uuid4(),
                "scope": rule.scope,
                "identifier_hash": hash_identifier(rule.identifier),
                "window_start": window_start,
                "now": now,
            },
        )
        or 0
    )
    db.commit()
    if count <= rule.limit:
        return None
    retry_after = rule.window_seconds - int(now.timestamp() % rule.window_seconds)
    return max(1, retry_after)


def _client_ip(request: Request) -> str:
    """Use the transport-provided peer address, never a spoofable header."""
    return request.client.host if request.client else "unknown"


async def _json_email(request: Request) -> str | None:
    """Best-effort email extraction for account-scoped login limits."""
    try:
        body: Any = await request.json()
    except Exception:
        return None
    if not isinstance(body, dict):
        return None
    email = body.get("email")
    return str(email).strip().lower() if email else None


def _access_identity(request: Request, settings: Settings) -> str:
    """Use the authenticated subject when valid, otherwise the client IP."""
    authorization = request.headers.get("Authorization", "")
    if not authorization.lower().startswith("bearer "):
        return _client_ip(request)
    try:
        payload = decode_token(settings, authorization.split(" ", 1)[1].strip(), "access")
        subject = payload.get("sub")
    except (jwt.PyJWTError, ValueError, IndexError):
        return _client_ip(request)
    return str(subject) if subject else _client_ip(request)


def _rules_for_request(request: Request, settings: Settings) -> list[RateLimitRule]:
    """Map sensitive endpoint categories to their shared rate limits."""
    path = request.url.path
    method = request.method.upper()
    rules: list[RateLimitRule] = []

    if path == "/api/v1/auth/login" and method == "POST":
        rules.append(
            RateLimitRule(
                "login_ip",
                _client_ip(request),
                settings.rate_limit_login_ip_per_minute,
                60,
            )
        )
    if path == "/api/v1/auth/forgot-password" and method == "POST":
        rules.append(
            RateLimitRule(
                "password_reset_ip",
                _client_ip(request),
                settings.rate_limit_password_reset_ip_per_hour,
                3600,
            )
        )
    if path == "/api/v1/auth/refresh" and method == "POST":
        refresh_token = request.cookies.get(settings.refresh_cookie_name, "")
        rules.append(
            RateLimitRule(
                "refresh_session",
                refresh_token or _client_ip(request),
                settings.rate_limit_refresh_session_per_minute,
                60,
            )
        )
    if path == "/api/v1/tickets" and method == "POST":
        rules.append(
            RateLimitRule(
                "ticket_create_user",
                _access_identity(request, settings),
                settings.rate_limit_ticket_create_user_per_hour,
                3600,
            )
        )
    if (
        method == "POST"
        and "/attachments" in path
        and not path.endswith("/download")
    ):
        rules.append(
            RateLimitRule(
                "upload_user",
                _access_identity(request, settings),
                settings.rate_limit_upload_user_per_hour,
                3600,
            )
        )
    if method == "GET" and (
        path == "/api/v1/knowledge/articles" or path == "/api/v1/faqs"
    ):
        if request.query_params.get("search"):
            rules.append(
                RateLimitRule(
                    "public_search_ip",
                    _client_ip(request),
                    settings.rate_limit_search_ip_per_minute,
                    60,
                )
            )
    return rules


async def enforce_rate_limits(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Reject requests above a configured limit with a safe 429 response."""
    settings = get_settings()
    if not settings.rate_limit_enabled:
        return await call_next(request)

    rules = _rules_for_request(request, settings)
    account_email: str | None = None
    if request.method.upper() == "POST" and request.url.path in {
        "/api/v1/auth/login",
        "/api/v1/auth/forgot-password",
    }:
        account_email = await _json_email(request)
    if account_email:
        if request.url.path == "/api/v1/auth/login":
            rules.append(
                RateLimitRule(
                    "login_account",
                    account_email,
                    settings.rate_limit_login_account_per_15m,
                    900,
                )
            )
        else:
            rules.append(
                RateLimitRule(
                    "password_reset_account",
                    account_email,
                    settings.rate_limit_password_reset_account_per_hour,
                    3600,
                )
            )

    if not rules:
        return await call_next(request)

    override = request.app.dependency_overrides.get(get_db)
    if override is not None:
        generator = override()
        db = next(generator)
        should_close = False
    else:
        generator = None
        db = SessionLocal()
        should_close = True

    try:
        for rule in rules:
            retry_after = consume_rate_limit(db, rule)
            if retry_after is not None:
                return JSONResponse(
                    status_code=429,
                    content={
                        "error": {
                            "code": ErrorCode.RATE_LIMITED,
                            "message": "Too many requests",
                            "details": [],
                        }
                    },
                    headers={"Retry-After": str(retry_after)},
                )
    except SQLAlchemyError:
        logger.exception("Rate-limit storage failure")
        return JSONResponse(
            status_code=503,
            content={
                "error": {
                    "code": ErrorCode.INTERNAL_SERVER_ERROR,
                    "message": "Rate-limit storage is unavailable",
                    "details": [],
                }
            },
        )
    finally:
        if should_close:
            db.close()
        elif generator is not None:
            generator.close()

    return await call_next(request)
