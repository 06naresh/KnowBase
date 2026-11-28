"""Approved domain value sets used by database constraints and services."""

from enum import StrEnum


class TicketStatus(StrEnum):
    OPEN = "OPEN"
    IN_PROGRESS = "IN_PROGRESS"
    WAITING_FOR_CUSTOMER = "WAITING_FOR_CUSTOMER"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class TicketPriority(StrEnum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    URGENT = "URGENT"


class ArticleStatus(StrEnum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    ARCHIVED = "ARCHIVED"


class NotificationType(StrEnum):
    """Approved internal event labels stored in notifications.notification_type."""

    TICKET_CREATED = "TICKET_CREATED"
    AGENT_RESPONSE = "AGENT_RESPONSE"
    TICKET_STATUS_CHANGED = "TICKET_STATUS_CHANGED"
    TICKET_ASSIGNED = "TICKET_ASSIGNED"
    ACCOUNT_CREATED = "ACCOUNT_CREATED"
    ACCOUNT_ACTIVATED = "ACCOUNT_ACTIVATED"
    ACCOUNT_DEACTIVATED = "ACCOUNT_DEACTIVATED"
    ACCOUNT_ROLE_CHANGED = "ACCOUNT_ROLE_CHANGED"
    ACCOUNT_SOFT_DELETED = "ACCOUNT_SOFT_DELETED"
    ACCOUNT_RESTORED = "ACCOUNT_RESTORED"
