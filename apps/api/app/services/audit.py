"""Read-only queries over the append-only audit log."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import AuditLog, User
from app.schemas.audit import AuditLogData
from app.schemas.user import Pagination

_SENSITIVE_KEY_PARTS = ("password", "token", "secret", "credential", "hash")


def _safe_value(value: Any) -> Any:
    """Remove anything that resembles a secret before returning audit details."""
    if isinstance(value, dict):
        return {
            key: _safe_value(item)
            for key, item in value.items()
            if not any(part in str(key).lower() for part in _SENSITIVE_KEY_PARTS)
        }
    if isinstance(value, list):
        return [_safe_value(item) for item in value]
    return value


def _safe_details(details: dict[str, Any] | None) -> dict[str, Any] | None:
    if details is None:
        return None
    cleaned = _safe_value(details)
    return cleaned if isinstance(cleaned, dict) else None


def _build_data(log: AuditLog, actor_email: str | None) -> AuditLogData:
    return AuditLogData(
        id=log.id,
        actor_id=log.actor_id,
        actor_email=actor_email,
        action=log.action,
        entity_type=log.entity_type,
        entity_id=log.entity_id,
        details=_safe_details(log.details),
        ip_address=str(log.ip_address) if log.ip_address is not None else None,
        created_at=log.created_at,
    )


def _filters(
    *,
    actor_id: uuid.UUID | None,
    action: str | None,
    entity_type: str | None,
    entity_id: uuid.UUID | None,
    created_from: datetime | None,
    created_to: datetime | None,
) -> list[Any]:
    conditions: list[Any] = []
    if actor_id is not None:
        conditions.append(AuditLog.actor_id == actor_id)
    if action is not None:
        conditions.append(AuditLog.action == action)
    if entity_type is not None:
        conditions.append(AuditLog.entity_type == entity_type)
    if entity_id is not None:
        conditions.append(AuditLog.entity_id == entity_id)
    if created_from is not None:
        conditions.append(AuditLog.created_at >= created_from)
    if created_to is not None:
        conditions.append(AuditLog.created_at <= created_to)
    return conditions


def list_logs(
    db: Session,
    *,
    actor_id: uuid.UUID | None,
    action: str | None,
    entity_type: str | None,
    entity_id: uuid.UUID | None,
    created_from: datetime | None,
    created_to: datetime | None,
    page: int,
    page_size: int,
) -> tuple[list[AuditLogData], Pagination]:
    """Return a filtered, newest-first page of audit records."""
    conditions = _filters(
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        created_from=created_from,
        created_to=created_to,
    )
    total = int(
        db.scalar(
            select(func.count()).select_from(AuditLog).where(*conditions)
        )
        or 0
    )
    rows = db.execute(
        select(AuditLog, User.email)
        .outerjoin(User, User.id == AuditLog.actor_id)
        .where(*conditions)
        .order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return (
        [_build_data(log, email) for log, email in rows],
        Pagination(
            page=page,
            page_size=page_size,
            total_items=total,
            total_pages=(total + page_size - 1) // page_size,
        ),
    )


def get_log(db: Session, audit_id: uuid.UUID) -> AuditLogData | None:
    """Return one audit record, including the actor email when available."""
    row = db.execute(
        select(AuditLog, User.email)
        .outerjoin(User, User.id == AuditLog.actor_id)
        .where(AuditLog.id == audit_id)
    ).first()
    if row is None:
        return None
    log, email = row
    return _build_data(log, email)
