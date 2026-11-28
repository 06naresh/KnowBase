"""Response schemas for read-only administrative audit-log endpoints."""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel

from app.schemas.user import Pagination


class AuditLogData(BaseModel):
    """Safe audit record; never contains passwords or authentication tokens."""

    id: uuid.UUID
    actor_id: uuid.UUID | None
    actor_email: str | None
    action: str
    entity_type: str
    entity_id: uuid.UUID | None
    details: dict[str, Any] | None
    ip_address: str | None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    """Paginated audit-log list."""

    data: list[AuditLogData]
    pagination: Pagination


class AuditLogResponse(BaseModel):
    """Single audit-log envelope."""

    data: AuditLogData
    message: str
