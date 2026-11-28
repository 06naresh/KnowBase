"""Data-access helpers for user management and RBAC lookups."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import AuditLog, Permission, Role, RolePermission, User


def get_user_by_id(
    db: Session, user_id: uuid.UUID, *, for_update: bool = False
) -> User | None:
    """Find a user by ID, optionally locking the row for an update."""
    statement = select(User).where(User.id == user_id)
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def get_role_by_name(db: Session, name: str, *, for_update: bool = False) -> Role | None:
    """Find an approved role by name."""
    statement = select(Role).where(Role.name == name)
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def get_permission_names_for_role(db: Session, role_id: uuid.UUID) -> set[str]:
    """Return the current permission names assigned to a role."""
    return set(
        db.scalars(
            select(Permission.name)
            .join(RolePermission, RolePermission.permission_id == Permission.id)
            .where(RolePermission.role_id == role_id)
        ).all()
    )


def count_active_admins(db: Session, admin_role_id: uuid.UUID) -> int:
    """Count active, non-deleted users with the administrator role."""
    return int(
        db.scalar(
            select(func.count())
            .select_from(User)
            .where(
                User.role_id == admin_role_id,
                User.is_active.is_(True),
                User.deleted_at.is_(None),
            )
        )
        or 0
    )


def list_users(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
    role: str | None,
    is_active: bool | None,
) -> tuple[list[User], int]:
    """Return one page of non-deleted users and the total matching count."""
    conditions = [User.deleted_at.is_(None)]
    if search:
        pattern = f"%{search}%"
        conditions.append(
            or_(
                User.email.ilike(pattern),
                User.first_name.ilike(pattern),
                User.last_name.ilike(pattern),
            )
        )
    if role is not None:
        conditions.append(Role.name == role)
    if is_active is not None:
        conditions.append(User.is_active.is_(is_active))

    base = select(User).join(Role, User.role_id == Role.id).where(*conditions)
    total = int(
        db.scalar(
            select(func.count())
            .select_from(User)
            .join(Role, User.role_id == Role.id)
            .where(*conditions)
        )
        or 0
    )
    users = list(
        db.scalars(
            base.order_by(User.created_at.desc(), User.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return users, total


def record_account_audit(
    db: Session,
    *,
    actor_id: uuid.UUID,
    action: str,
    user_id: uuid.UUID,
    details: dict[str, Any] | None = None,
) -> None:
    """Append an account-management audit entry without storing secrets."""
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            entity_type="USER",
            entity_id=user_id,
            details={"user_id": str(user_id), **(details or {})},
            created_at=datetime.now(UTC),
        )
    )
