"""Request and response schemas for user notification endpoints."""

import uuid
from datetime import datetime

from pydantic import BaseModel

from app.schemas.user import Pagination


class NotificationData(BaseModel):
    """Safe user-facing notification representation."""

    id: uuid.UUID
    title: str
    message: str
    notification_type: str
    related_ticket_id: uuid.UUID | None
    is_read: bool
    created_at: datetime
    read_at: datetime | None


class NotificationListResponse(BaseModel):
    """Paginated list of notifications owned by the current user."""

    data: list[NotificationData]
    pagination: Pagination


class NotificationResponse(BaseModel):
    """Single-notification envelope."""

    data: NotificationData
    message: str


class NotificationReadAllData(BaseModel):
    """Result of marking the current user's unread notifications as read."""

    updated_count: int


class NotificationReadAllResponse(BaseModel):
    """Read-all operation envelope."""

    data: NotificationReadAllData
    message: str


class NotificationDeletedData(BaseModel):
    """Confirmation that an owned notification was removed."""

    id: uuid.UUID
    deleted: bool = True


class NotificationDeletedResponse(BaseModel):
    """Notification deletion envelope."""

    data: NotificationDeletedData
    message: str
