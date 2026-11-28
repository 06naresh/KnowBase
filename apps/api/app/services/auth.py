"""Authentication business rules and transaction coordination."""

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from urllib.parse import quote

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.email import EmailSender
from app.core.errors import ApiError, ErrorCode
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    generate_reset_token,
    hash_password,
    hash_token,
    sanitize_device_summary,
    verify_csrf_token,
    verify_password,
)
from app.models import User, UserSession
from app.repositories import auth as auth_repository
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
)


@dataclass(frozen=True)
class AuthResult:
    """Tokens and user resolved by a successful authentication operation."""

    user: User
    access_token: str
    refresh_token: str
    session_id: uuid.UUID
    expires_in: int


def _is_usable_user(user: User | None) -> bool:
    return user is not None and user.is_active and user.deleted_at is None


def register(db: Session, request: RegisterRequest) -> User:
    """Create a CUSTOMER account from a public registration request."""
    role = auth_repository.get_role_by_name(db, "CUSTOMER")
    if role is None:
        raise ApiError(
            500,
            ErrorCode.INTERNAL_SERVER_ERROR,
            "The customer role is not configured",
        )

    try:
        user = auth_repository.create_user(
            db,
            role_id=role.id,
            email=request.email,
            password_hash=hash_password(request.password),
            first_name=request.first_name,
            last_name=request.last_name,
        )
        auth_repository.record_user_audit(
            db,
            actor_id=None,
            action="USER_CREATED",
            user_id=user.id,
        )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ApiError(
            409,
            ErrorCode.RESOURCE_CONFLICT,
            "An account with this email already exists",
        ) from exc

    db.refresh(user)
    return user


def login(
    db: Session,
    settings: Settings,
    request: LoginRequest,
    user_agent: str | None,
) -> AuthResult:
    """Authenticate a user and start a server-side refresh session."""
    user = auth_repository.get_user_by_email(db, request.email)
    if not _is_usable_user(user) or not verify_password(user.password_hash, request.password):
        raise ApiError(
            401,
            ErrorCode.INVALID_CREDENTIALS,
            "The supplied email or password is incorrect",
        )

    user.last_login_at = datetime.now(UTC)
    refresh_token = generate_refresh_token()
    session = auth_repository.create_session(
        db,
        user_id=user.id,
        refresh_token_hash=hash_token(refresh_token),
        token_family_id=uuid.uuid4(),
        expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days),
        device_summary=sanitize_device_summary(user_agent),
    )
    access_token, expires_in = create_access_token(
        settings, user.id, session.id, user.role.name
    )
    db.commit()
    return AuthResult(
        user=user,
        access_token=access_token,
        refresh_token=refresh_token,
        session_id=session.id,
        expires_in=expires_in,
    )


def refresh(
    db: Session,
    settings: Settings,
    refresh_token: str | None,
    csrf_token: str | None,
    user_agent: str | None,
) -> AuthResult:
    """Rotate a refresh token transactionally and issue a new access token."""
    if not refresh_token:
        raise ApiError(
            401,
            ErrorCode.AUTHENTICATION_REQUIRED,
            "A refresh credential is required",
        )

    now = datetime.now(UTC)
    session = auth_repository.get_session_by_token_hash(
        db, hash_token(refresh_token), for_update=True
    )
    if session is None:
        raise ApiError(401, ErrorCode.INVALID_CREDENTIALS, "Invalid refresh credential")

    if session.revoked_at is not None:
        auth_repository.revoke_session_family(db, session.token_family_id, now)
        db.commit()
        raise ApiError(401, ErrorCode.INVALID_CREDENTIALS, "Invalid refresh credential")

    if session.expires_at <= now:
        raise ApiError(401, ErrorCode.INVALID_CREDENTIALS, "Refresh credential expired")

    user = db.get(User, session.user_id)
    if not _is_usable_user(user):
        raise ApiError(401, ErrorCode.INVALID_CREDENTIALS, "Account is unavailable")

    require_csrf_token(settings, csrf_token, session.id)

    new_refresh_token = generate_refresh_token()
    new_session = auth_repository.create_session(
        db,
        user_id=user.id,
        refresh_token_hash=hash_token(new_refresh_token),
        token_family_id=session.token_family_id,
        expires_at=now + timedelta(days=settings.refresh_token_expire_days),
        device_summary=sanitize_device_summary(user_agent),
    )
    session.revoked_at = now
    session.last_used_at = now
    session.replaced_by_session_id = new_session.id
    new_session.last_used_at = now

    access_token, expires_in = create_access_token(
        settings, user.id, new_session.id, user.role.name
    )
    db.commit()
    return AuthResult(
        user=user,
        access_token=access_token,
        refresh_token=new_refresh_token,
        session_id=new_session.id,
        expires_in=expires_in,
    )


def logout(db: Session, session_id: uuid.UUID) -> None:
    """Revoke the session associated with the access token."""
    session = db.get(UserSession, session_id)
    if session is not None and session.revoked_at is None:
        session.revoked_at = datetime.now(UTC)
        session.last_used_at = session.revoked_at
        db.commit()


def forgot_password(
    db: Session,
    settings: Settings,
    request: ForgotPasswordRequest,
    email_sender: EmailSender,
) -> None:
    """Create a reset token and attempt delivery without revealing account existence."""
    user = auth_repository.get_user_by_email(db, request.email)
    if _is_usable_user(user):
        now = datetime.now(UTC)
        auth_repository.invalidate_pending_reset_tokens(db, user.id, now)
        raw_token = generate_reset_token()
        auth_repository.create_reset_token(
            db,
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(UTC)
            + timedelta(minutes=settings.password_reset_expire_minutes),
        )
        db.commit()
        separator = "&" if "?" in settings.password_reset_base_url else "?"
        link = (
            f"{settings.password_reset_base_url}{separator}token={quote(raw_token)}"
        )
        email_sender.send(
            user.email,
            "Reset your KnowBase password",
            f"Use this single-use link to reset your password: {link}",
        )


def reset_password(
    db: Session, request: ResetPasswordRequest
) -> None:
    """Consume a reset token, change the password, and revoke all sessions."""
    record = auth_repository.get_active_reset_token(
        db, hash_token(request.token), for_update=True
    )
    if record is None:
        raise ApiError(
            400,
            ErrorCode.VALIDATION_ERROR,
            "The reset token is invalid or has expired",
        )

    user = db.get(User, record.user_id)
    if not _is_usable_user(user):
        raise ApiError(
            400,
            ErrorCode.VALIDATION_ERROR,
            "The reset token is invalid or has expired",
        )

    now = datetime.now(UTC)
    user.password_hash = hash_password(request.password)
    record.used_at = now
    auth_repository.revoke_all_user_sessions(db, user.id, now)
    auth_repository.record_user_audit(
        db,
        actor_id=None,
        action="PASSWORD_RESET",
        user_id=user.id,
    )
    db.commit()


def require_csrf_token(
    settings: Settings, csrf_token: str | None, session_id: uuid.UUID
) -> None:
    """Reject a cookie-authenticated request without a valid session-bound CSRF token."""
    if not csrf_token or not verify_csrf_token(settings, csrf_token, session_id):
        raise ApiError(
            403,
            ErrorCode.PERMISSION_DENIED,
            "CSRF token is required for cookie-authenticated requests",
        )


def verify_logout_csrf(
    settings: Settings,
    header_token: str | None,
    cookie_token: str | None,
    session_id: uuid.UUID,
) -> None:
    """Enforce double-submit CSRF validation for the logout endpoint."""
    if not header_token or not cookie_token or header_token != cookie_token:
        raise ApiError(
            403,
            ErrorCode.PERMISSION_DENIED,
            "CSRF token is required for cookie-authenticated requests",
        )
    require_csrf_token(settings, header_token, session_id)
