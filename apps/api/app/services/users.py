"""User-management business rules and transaction coordination."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.constants import APPROVED_ROLES
from app.core.errors import ApiError, ErrorCode
from app.core.security import hash_password
from app.models import User, UserProfile
from app.models.enums import NotificationType
from app.repositories import auth as auth_repository
from app.repositories import users as user_repository
from app.services import notifications as notification_service
from app.schemas.user import (
    AdminCreateUserRequest,
    AdminUserUpdateRequest,
    RoleUpdateRequest,
    SelfUpdateRequest,
    StatusUpdateRequest,
)

# Fixed advisory-lock key serializes all operations that can reduce the active admin set.
LAST_ADMIN_LOCK_KEY = 0x4B4256444D494E


def _acquire_last_admin_lock(db: Session) -> None:
    """Hold a transaction-scoped PostgreSQL lock for admin-count decisions."""
    db.execute(text("SELECT pg_advisory_xact_lock(:key)"), {"key": LAST_ADMIN_LOCK_KEY})


def _get_target(db: Session, user_id: uuid.UUID) -> User:
    target = user_repository.get_user_by_id(db, user_id)
    if target is None:
        raise ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "User not found")
    return target


def list_users(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
    role: str | None,
    is_active: bool | None,
) -> tuple[list[User], int]:
    """Return one page of users for the administrator directory."""
    return user_repository.list_users(
        db,
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        is_active=is_active,
    )


def get_user_for_view(db: Session, user_id: uuid.UUID) -> User:
    """Load a user for an authorized profile view."""
    return _get_target(db, user_id)


def _active_admin_role_id(db: Session) -> uuid.UUID | None:
    role = user_repository.get_role_by_name(db, "ADMIN")
    return role.id if role is not None else None


def _revoke_sessions_with_audit(
    db: Session, actor_id: uuid.UUID, user_id: uuid.UUID, at: datetime
) -> None:
    """Revoke sessions and record the required account-security audit event."""
    auth_repository.revoke_all_user_sessions(db, user_id, at)
    user_repository.record_account_audit(
        db,
        actor_id=actor_id,
        action="USER_SESSIONS_REVOKED",
        user_id=user_id,
        details={"reason": "account security operation"},
    )


def _reject_last_active_admin_change(
    db: Session, target: User, new_role: str | None = None, *, deactivate: bool = False
) -> None:
    """Reject a change that would leave no active administrator."""
    if target.deleted_at is not None or not target.is_active:
        return
    if target.role.name != "ADMIN":
        return
    if new_role is not None and new_role == "ADMIN":
        return
    if not deactivate and new_role is None:
        return

    admin_role_id = _active_admin_role_id(db)
    if admin_role_id is None or user_repository.count_active_admins(db, admin_role_id) <= 1:
        raise ApiError(
            409,
            ErrorCode.LAST_ACTIVE_ADMIN_REQUIRED,
            "At least one active administrator must remain",
        )


def create_user(
    db: Session, actor_id: uuid.UUID, request: AdminCreateUserRequest
) -> User:
    """Create any approved account type through the administrator workflow."""
    role = user_repository.get_role_by_name(db, request.role)
    if role is None:
        raise ApiError(422, ErrorCode.VALIDATION_ERROR, "Unsupported role")

    try:
        user = auth_repository.create_user(
            db,
            role_id=role.id,
            email=request.email,
            password_hash=hash_password(request.password),
            first_name=request.first_name,
            last_name=request.last_name,
        )
        action = "ADMIN_CREATED" if request.role == "ADMIN" else "USER_CREATED"
        user_repository.record_account_audit(
            db,
            actor_id=actor_id,
            action=action,
            user_id=user.id,
            details={"role": request.role},
        )
        notification_service.notify_account_event(
            db,
            user_id=user.id,
            notification_type=NotificationType.ACCOUNT_CREATED,
            title="Your KnowBase account was created",
            message="An administrator created your account. You can sign in now.",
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


def update_self(db: Session, user_id: uuid.UUID, request: SelfUpdateRequest) -> User:
    """Update only the allowlisted fields on the current user's profile."""
    user = _get_target(db, user_id)
    values = request.model_dump(exclude_unset=True)
    for field in ("first_name", "last_name"):
        if field in values:
            setattr(user, field, values[field])

    profile_values = {
        key: values[key] for key in ("phone", "avatar_url", "timezone") if key in values
    }
    if profile_values:
        profile = user.profile
        if profile is None:
            profile = UserProfile(user_id=user.id)
            db.add(profile)
        for field, value in profile_values.items():
            setattr(profile, field, value)

    db.commit()
    db.refresh(user)
    return user


def update_user(
    db: Session, actor_id: uuid.UUID, user_id: uuid.UUID, request: AdminUserUpdateRequest
) -> User:
    """Update non-security user fields through the administrator workflow."""
    user = _get_target(db, user_id)
    values = request.model_dump(exclude_unset=True)

    if "email" in values and values["email"] != user.email:
        existing = auth_repository.get_user_by_email(db, values["email"])
        if existing is not None and existing.id != user.id:
            raise ApiError(
                409,
                ErrorCode.RESOURCE_CONFLICT,
                "An account with this email already exists",
            )

    for field in ("first_name", "last_name", "email", "is_verified"):
        if field in values:
            setattr(user, field, values[field])

    changed_fields = sorted(values)
    if changed_fields:
        user_repository.record_account_audit(
            db,
            actor_id=actor_id,
            action="USER_UPDATED",
            user_id=user.id,
            details={"changed_fields": changed_fields},
        )

    try:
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


def set_status(
    db: Session,
    actor_id: uuid.UUID,
    user_id: uuid.UUID,
    request: StatusUpdateRequest,
) -> User:
    """Activate or deactivate an account with lifecycle safeguards."""
    _acquire_last_admin_lock(db)
    target = user_repository.get_user_by_id(db, user_id, for_update=True)
    if target is None:
        raise ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "User not found")

    now = datetime.now(UTC)
    previous_active = target.is_active
    if request.is_active:
        if target.deleted_at is not None:
            raise ApiError(
                409,
                ErrorCode.RESOURCE_CONFLICT,
                "A soft-deleted account cannot be activated directly",
            )
    else:
        _reject_last_active_admin_change(db, target, deactivate=True)

    target.is_active = request.is_active
    if not request.is_active:
        target.deactivation_reason = request.reason
        _revoke_sessions_with_audit(db, actor_id, target.id, now)

    user_repository.record_account_audit(
        db,
        actor_id=actor_id,
        action="USER_ACTIVATED" if request.is_active else "USER_DEACTIVATED",
        user_id=target.id,
        details={
            "previous_is_active": previous_active,
            "new_is_active": request.is_active,
            **({"reason": request.reason} if request.reason else {}),
        },
    )
    if request.is_active and not previous_active:
        notification_service.notify_account_event(
            db,
            user_id=target.id,
            notification_type=NotificationType.ACCOUNT_ACTIVATED,
            title="Your account is active",
            message="Your KnowBase account was reactivated and you can sign in.",
        )
    elif not request.is_active:
        notification_service.notify_account_event(
            db,
            user_id=target.id,
            notification_type=NotificationType.ACCOUNT_DEACTIVATED,
            title="Your account was deactivated",
            message="Your KnowBase account is no longer active.",
        )
    db.commit()
    db.refresh(target)
    return target


def change_role(
    db: Session, actor_id: uuid.UUID, user_id: uuid.UUID, request: RoleUpdateRequest
) -> User:
    """Change a user's role with live permission and last-admin checks."""
    _acquire_last_admin_lock(db)
    role = user_repository.get_role_by_name(db, request.role, for_update=True)
    if role is None or request.role not in APPROVED_ROLES:
        raise ApiError(422, ErrorCode.VALIDATION_ERROR, "Unsupported role")

    target = user_repository.get_user_by_id(db, user_id, for_update=True)
    if target is None:
        raise ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "User not found")

    _reject_last_active_admin_change(db, target, new_role=request.role)

    previous_role = target.role.name
    now = datetime.now(UTC)
    target.role_id = role.id
    _revoke_sessions_with_audit(db, actor_id, target.id, now)
    user_repository.record_account_audit(
        db,
        actor_id=actor_id,
        action="USER_ROLE_CHANGED",
        user_id=target.id,
        details={"previous_role": previous_role, "new_role": request.role},
    )
    if request.role != previous_role:
        notification_service.notify_account_event(
            db,
            user_id=target.id,
            notification_type=NotificationType.ACCOUNT_ROLE_CHANGED,
            title="Your account role changed",
            message=f"Your KnowBase role is now {request.role}.",
        )
    db.commit()
    db.refresh(target)
    return target


def soft_delete(
    db: Session, actor_id: uuid.UUID, user_id: uuid.UUID, reason: str | None
) -> User:
    """Soft-delete an account while preserving historical records."""
    _acquire_last_admin_lock(db)
    target = user_repository.get_user_by_id(db, user_id, for_update=True)
    if target is None:
        raise ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "User not found")
    if target.deleted_at is not None:
        raise ApiError(409, ErrorCode.RESOURCE_CONFLICT, "Account is already deleted")

    _reject_last_active_admin_change(db, target, deactivate=True)

    now = datetime.now(UTC)
    target.is_active = False
    target.deleted_at = now
    target.deleted_by = actor_id
    target.deactivation_reason = reason
    _revoke_sessions_with_audit(db, actor_id, target.id, now)
    user_repository.record_account_audit(
        db,
        actor_id=actor_id,
        action="USER_SOFT_DELETED",
        user_id=target.id,
        details={"reason": reason} if reason else {},
    )
    notification_service.notify_account_event(
        db,
        user_id=target.id,
        notification_type=NotificationType.ACCOUNT_SOFT_DELETED,
        title="Your account was removed from active use",
        message="An administrator removed your KnowBase account from active use.",
    )
    db.commit()
    db.refresh(target)
    return target


def restore(db: Session, actor_id: uuid.UUID, user_id: uuid.UUID) -> User:
    """Restore a soft-deleted account without restoring revoked sessions."""
    target = user_repository.get_user_by_id(db, user_id, for_update=True)
    if target is None:
        raise ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "User not found")
    if target.deleted_at is None:
        raise ApiError(409, ErrorCode.RESOURCE_CONFLICT, "Account is not deleted")

    target.deleted_at = None
    target.deleted_by = None
    target.deactivation_reason = None
    target.is_active = True
    user_repository.record_account_audit(
        db,
        actor_id=actor_id,
        action="USER_RESTORED",
        user_id=target.id,
        details={},
    )
    notification_service.notify_account_event(
        db,
        user_id=target.id,
        notification_type=NotificationType.ACCOUNT_RESTORED,
        title="Your account was restored",
        message="Your KnowBase account was restored and you can sign in.",
    )
    db.commit()
    db.refresh(target)
    return target


def build_details(user: User) -> dict[str, Any]:
    """Extract safe detail fields from a user and its optional profile."""
    profile = user.profile
    return {
        "id": user.id,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "role": user.role.name,
        "is_active": user.is_active,
        "is_verified": user.is_verified,
        "created_at": user.created_at,
        "updated_at": user.updated_at,
        "last_login_at": user.last_login_at,
        "deleted_at": user.deleted_at,
        "phone": profile.phone if profile else None,
        "avatar_url": profile.avatar_url if profile else None,
        "timezone": profile.timezone if profile else None,
    }
