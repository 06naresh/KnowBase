"""Data-access helpers for user-scoped notifications."""

import uuid
from datetime import datetime

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models import Notification


def list_notifications(
    db: Session,
    *,
    user_id: uuid.UUID,
    page: int,
    page_size: int,
    is_read: bool | None,
) -> tuple[list[Notification], int]:
    """Return one page of notifications owned by a single user."""
    conditions = [Notification.user_id == user_id]
    if is_read is not None:
        conditions.append(Notification.is_read.is_(is_read))

    base = select(Notification).where(*conditions)
    total = int(
        db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(*conditions)
        )
        or 0
    )
    notifications = list(
        db.scalars(
            base.order_by(Notification.created_at.desc(), Notification.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return notifications, total


def get_for_user(
    db: Session,
    notification_id: uuid.UUID,
    user_id: uuid.UUID,
    *,
    for_update: bool = False,
) -> Notification | None:
    """Find a notification only when it belongs to the requested user."""
    statement = select(Notification).where(
        Notification.id == notification_id,
        Notification.user_id == user_id,
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def mark_unread_read(
    db: Session, *, user_id: uuid.UUID, read_at: datetime
) -> int:
    """Mark all unread notifications for one user as read."""
    result = db.execute(
        update(Notification)
        .where(
            Notification.user_id == user_id,
            Notification.is_read.is_(False),
        )
        .values(is_read=True, read_at=read_at)
    )
    return int(result.rowcount or 0)


def delete_notification(db: Session, notification: Notification) -> None:
    """Remove one already-authorized notification."""
    db.delete(notification)
    db.flush()
