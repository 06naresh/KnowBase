"""User notification business rules, ownership checks, and state changes."""

import uuid
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.errors import ApiError, ErrorCode
from app.models import Notification, Ticket
from app.models.enums import NotificationType
from app.repositories import notifications as notification_repository
from app.schemas.notification import NotificationData


def _now() -> datetime:
    return datetime.now(UTC)


def _not_found() -> ApiError:
    return ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "Notification not found")


def _truncate(value: str, limit: int = 220) -> str:
    """Keep generated titles inside the VARCHAR(255) notification column."""
    return value if len(value) <= limit else f"{value[: limit - 1]}…"


def _create(
    db: Session,
    *,
    user_id: uuid.UUID,
    notification_type: NotificationType,
    title: str,
    message: str,
    related_ticket_id: uuid.UUID | None = None,
) -> Notification:
    """Create a notification in the caller's transaction; commit stays with the caller."""
    return notification_repository.create_notification(
        db,
        user_id=user_id,
        title=_truncate(title),
        message=message,
        notification_type=notification_type.value,
        related_ticket_id=related_ticket_id,
        created_at=_now(),
    )


def notify_new_ticket(db: Session, ticket: Ticket) -> int:
    """Notify active agents that a new ticket is waiting in their queue."""
    count = 0
    for agent_id in notification_repository.list_active_agent_ids(db):
        _create(
            db,
            user_id=agent_id,
            notification_type=NotificationType.TICKET_CREATED,
            title=f"New ticket #{ticket.ticket_number}: {ticket.subject}",
            message=(
                f"A new support ticket was created: {ticket.subject}. "
                "Review it when you are ready."
            ),
            related_ticket_id=ticket.id,
        )
        count += 1
    return count


def notify_agent_response(db: Session, ticket: Ticket) -> Notification:
    """Notify the ticket customer when support posts a public reply."""
    return _create(
        db,
        user_id=ticket.customer_id,
        notification_type=NotificationType.AGENT_RESPONSE,
        title=f"New reply on ticket #{ticket.ticket_number}",
        message=f"Support replied to ticket #{ticket.ticket_number}: {ticket.subject}.",
        related_ticket_id=ticket.id,
    )


def notify_status_change(
    db: Session,
    ticket: Ticket,
    *,
    old_status: str,
    new_status: str,
    actor_id: uuid.UUID,
) -> Notification | None:
    """Notify the customer about a staff-driven status change."""
    if actor_id == ticket.customer_id:
        return None
    return _create(
        db,
        user_id=ticket.customer_id,
        notification_type=NotificationType.TICKET_STATUS_CHANGED,
        title=f"Ticket #{ticket.ticket_number} status changed",
        message=f"Status changed from {old_status} to {new_status}.",
        related_ticket_id=ticket.id,
    )


def notify_assignment(
    db: Session, ticket: Ticket, assignee_id: uuid.UUID
) -> Notification:
    """Notify the assigned staff member about a new or changed assignment."""
    return _create(
        db,
        user_id=assignee_id,
        notification_type=NotificationType.TICKET_ASSIGNED,
        title=f"Ticket #{ticket.ticket_number} assigned to you",
        message=f"You were assigned to ticket #{ticket.ticket_number}: {ticket.subject}.",
        related_ticket_id=ticket.id,
    )


def notify_account_event(
    db: Session,
    *,
    user_id: uuid.UUID,
    notification_type: NotificationType,
    title: str,
    message: str,
) -> Notification:
    """Notify a user about an approved administrative account event."""
    return _create(
        db,
        user_id=user_id,
        notification_type=notification_type,
        title=title,
        message=message,
    )


def build_notification_data(notification: Notification) -> NotificationData:
    """Build the safe notification payload exposed by the API."""
    return NotificationData(
        id=notification.id,
        title=notification.title,
        message=notification.message,
        notification_type=notification.notification_type,
        related_ticket_id=notification.related_ticket_id,
        is_read=notification.is_read,
        created_at=notification.created_at,
        read_at=notification.read_at,
    )


def list_notifications(
    db: Session,
    *,
    user_id: uuid.UUID,
    page: int,
    page_size: int,
    is_read: bool | None,
) -> tuple[list[Notification], int]:
    """Return notifications using a server-enforced owner filter."""
    return notification_repository.list_notifications(
        db,
        user_id=user_id,
        page=page,
        page_size=page_size,
        is_read=is_read,
    )


def mark_read(
    db: Session, notification_id: uuid.UUID, user_id: uuid.UUID
) -> Notification:
    """Mark one owned notification as read, concealing all other records."""
    notification = notification_repository.get_for_user(
        db, notification_id, user_id, for_update=True
    )
    if notification is None:
        raise _not_found()

    notification.is_read = True
    if notification.read_at is None:
        notification.read_at = _now()
    db.commit()
    return db.get(Notification, notification.id) or notification


def mark_all_read(db: Session, user_id: uuid.UUID) -> int:
    """Mark every unread notification owned by the user as read in one transaction."""
    updated_count = notification_repository.mark_unread_read(
        db, user_id=user_id, read_at=_now()
    )
    db.commit()
    return updated_count


def delete_notification(
    db: Session, notification_id: uuid.UUID, user_id: uuid.UUID
) -> uuid.UUID:
    """Delete one owned notification, concealing all other records."""
    notification = notification_repository.get_for_user(
        db, notification_id, user_id, for_update=True
    )
    if notification is None:
        raise _not_found()

    deleted_id = notification.id
    notification_repository.delete_notification(db, notification)
    db.commit()
    return deleted_id
