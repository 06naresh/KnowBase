"""Authenticated, user-scoped notification retrieval and management APIs."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentAuth, DbSession, require_role
from app.schemas.notification import (
    NotificationDeletedResponse,
    NotificationListResponse,
    NotificationReadAllResponse,
    NotificationResponse,
)
from app.schemas.user import Pagination
from app.services import notifications as notification_service

router = APIRouter(prefix="/notifications", tags=["notifications"])

Authenticated = Annotated[
    CurrentAuth, Depends(require_role("CUSTOMER", "AGENT", "ADMIN"))
]


@router.get("", response_model=NotificationListResponse)
def list_notifications(
    db: DbSession,
    auth: Authenticated,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    is_read: bool | None = None,
) -> NotificationListResponse:
    """List only the authenticated user's notifications."""
    notifications, total = notification_service.list_notifications(
        db,
        user_id=auth.user.id,
        page=page,
        page_size=page_size,
        is_read=is_read,
    )
    return NotificationListResponse(
        data=[
            notification_service.build_notification_data(notification)
            for notification in notifications
        ],
        pagination=Pagination(
            page=page,
            page_size=page_size,
            total_items=total,
            total_pages=(total + page_size - 1) // page_size,
        ),
    )


@router.patch("/read-all", response_model=NotificationReadAllResponse)
def mark_all_read(db: DbSession, auth: Authenticated) -> NotificationReadAllResponse:
    """Mark all of the current user's unread notifications as read."""
    updated_count = notification_service.mark_all_read(db, auth.user.id)
    return NotificationReadAllResponse(
        data={"updated_count": updated_count},
        message="Notifications marked as read successfully",
    )


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_read(
    notification_id: uuid.UUID, db: DbSession, auth: Authenticated
) -> NotificationResponse:
    """Mark one owned notification as read."""
    notification = notification_service.mark_read(db, notification_id, auth.user.id)
    return NotificationResponse(
        data=notification_service.build_notification_data(notification),
        message="Notification marked as read successfully",
    )


@router.delete("/{notification_id}", response_model=NotificationDeletedResponse)
def delete_notification(
    notification_id: uuid.UUID, db: DbSession, auth: Authenticated
) -> NotificationDeletedResponse:
    """Delete one owned notification under the notification retention policy."""
    deleted_id = notification_service.delete_notification(
        db, notification_id, auth.user.id
    )
    return NotificationDeletedResponse(
        data={"id": deleted_id},
        message="Notification deleted successfully",
    )
