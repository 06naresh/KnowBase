"""Reusable FastAPI dependencies for database and authentication access."""

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Annotated

import jwt
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.email import EmailSender, NoopEmailSender, SMTPEmailSender
from app.core.errors import ApiError, ErrorCode
from app.core.security import decode_token
from app.db.session import get_db
from app.models import User, UserSession

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentAuth:
    """Authenticated user resolved from the current access token."""

    user: User
    session_id: uuid.UUID


def get_email_sender(settings: Annotated[Settings, Depends(get_settings)]) -> EmailSender:
    """Select the configured verified email transport."""
    if settings.smtp_host:
        return SMTPEmailSender(settings)
    return NoopEmailSender()


def get_current_auth(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> CurrentAuth:
    """Validate the bearer token and the current account status."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise ApiError(
            401,
            ErrorCode.AUTHENTICATION_REQUIRED,
            "Authentication is required",
        )

    try:
        payload = decode_token(settings, credentials.credentials, "access")
    except jwt.ExpiredSignatureError as exc:
        raise ApiError(401, ErrorCode.TOKEN_EXPIRED, "Access token has expired") from exc
    except (jwt.PyJWTError, ValueError) as exc:
        raise ApiError(
            401, ErrorCode.AUTHENTICATION_REQUIRED, "Access token is invalid"
        ) from exc

    try:
        user_id = uuid.UUID(payload["sub"])
        session_id = uuid.UUID(payload["sid"])
    except (KeyError, TypeError, ValueError) as exc:
        raise ApiError(
            401, ErrorCode.AUTHENTICATION_REQUIRED, "Access token is invalid"
        ) from exc

    user = db.get(User, user_id)
    if user is None or not user.is_active or user.deleted_at is not None:
        raise ApiError(401, ErrorCode.AUTHENTICATION_REQUIRED, "Account is unavailable")

    session = db.get(UserSession, session_id)
    if (
        session is None
        or session.user_id != user_id
        or session.revoked_at is not None
        or session.expires_at <= datetime.now(UTC)
    ):
        raise ApiError(401, ErrorCode.AUTHENTICATION_REQUIRED, "Session is unavailable")

    return CurrentAuth(user=user, session_id=session_id)


def verify_trusted_origin(
    request: Request, settings: Annotated[Settings, Depends(get_settings)]
) -> None:
    """Reject cookie-authenticated requests from untrusted origins."""
    origin = request.headers.get("origin")
    if not origin or origin not in settings.allowed_cors_origins:
        raise ApiError(
            403,
            ErrorCode.PERMISSION_DENIED,
            "Request origin is not trusted",
        )


DbSession = Annotated[Session, Depends(get_db)]
SettingsDependency = Annotated[Settings, Depends(get_settings)]
CurrentAuthDependency = Annotated[CurrentAuth, Depends(get_current_auth)]
EmailSenderDependency = Annotated[EmailSender, Depends(get_email_sender)]
