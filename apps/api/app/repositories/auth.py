"""Data-access helpers for authentication operations."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    PasswordResetToken,
    Role,
    User,
    UserSession,
)


def get_user_by_email(db: Session, email: str) -> User | None:
    """Look up a user by normalized email."""
    return db.scalar(select(User).where(User.email == email))


def get_role_by_name(db: Session, name: str) -> Role | None:
    """Look up an approved role by name."""
    return db.scalar(select(Role).where(Role.name == name))


def create_user(
    db: Session,
    *,
    role_id: uuid.UUID,
    email: str,
    password_hash: str,
    first_name: str,
    last_name: str | None,
) -> User:
    """Insert a user and flush it so relationships can be recorded."""
    user = User(
        role_id=role_id,
        email=email,
        password_hash=password_hash,
        first_name=first_name,
        last_name=last_name,
    )
    db.add(user)
    db.flush()
    return user


def record_user_audit(
    db: Session,
    *,
    actor_id: uuid.UUID | None,
    action: str,
    user_id: uuid.UUID,
) -> None:
    """Record an account action without storing secrets."""
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            entity_type="USER",
            entity_id=user_id,
            details={"user_id": str(user_id)},
            created_at=datetime.now(UTC),
        )
    )


def create_session(
    db: Session,
    *,
    user_id: uuid.UUID,
    refresh_token_hash: str,
    token_family_id: uuid.UUID,
    expires_at: datetime,
    device_summary: str | None,
) -> UserSession:
    """Insert a refresh-session record."""
    session = UserSession(
        user_id=user_id,
        refresh_token_hash=refresh_token_hash,
        token_family_id=token_family_id,
        expires_at=expires_at,
        device_summary=device_summary,
    )
    db.add(session)
    db.flush()
    return session


def get_session_by_token_hash(
    db: Session, token_hash: str, *, for_update: bool = False
) -> UserSession | None:
    """Find a refresh session by its token hash."""
    statement = select(UserSession).where(UserSession.refresh_token_hash == token_hash)
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def revoke_session_family(db: Session, family_id: uuid.UUID, at: datetime) -> None:
    """Revoke every session in a token family after suspected token reuse."""
    sessions = db.scalars(
        select(UserSession).where(
            UserSession.token_family_id == family_id, UserSession.revoked_at.is_(None)
        )
    ).all()
    for session in sessions:
        session.revoked_at = at


def revoke_all_user_sessions(
    db: Session, user_id: uuid.UUID, at: datetime
) -> None:
    """Revoke every active session belonging to a user."""
    sessions = db.scalars(
        select(UserSession).where(
            UserSession.user_id == user_id, UserSession.revoked_at.is_(None)
        )
    ).all()
    for session in sessions:
        session.revoked_at = at


def create_reset_token(
    db: Session,
    *,
    user_id: uuid.UUID,
    token_hash: str,
    expires_at: datetime,
) -> PasswordResetToken:
    """Insert a hashed, single-use password reset token."""
    record = PasswordResetToken(
        user_id=user_id,
        token_hash=token_hash,
        created_at=datetime.now(UTC),
        expires_at=expires_at,
    )
    db.add(record)
    db.flush()
    return record


def invalidate_pending_reset_tokens(
    db: Session, user_id: uuid.UUID, at: datetime
) -> None:
    """Invalidate any earlier unused reset tokens for the same user."""
    records = db.scalars(
        select(PasswordResetToken).where(
            PasswordResetToken.user_id == user_id,
            PasswordResetToken.used_at.is_(None),
        )
    ).all()
    for record in records:
        record.used_at = at


def get_active_reset_token(
    db: Session, token_hash: str, *, for_update: bool = False
) -> PasswordResetToken | None:
    """Find an unused, unexpired reset token."""
    statement = select(PasswordResetToken).where(
        PasswordResetToken.token_hash == token_hash,
        PasswordResetToken.used_at.is_(None),
        PasswordResetToken.expires_at > datetime.now(UTC),
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)
