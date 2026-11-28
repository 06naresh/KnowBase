"""Read-only audit-log endpoints for authorized administrators."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Query

from app.api.deps import DbSession, require_admin, require_permission
from app.core.errors import ApiError, ErrorCode
from app.schemas.audit import AuditLogListResponse, AuditLogResponse
from app.services import audit as audit_service

router = APIRouter(
    prefix="/audit-logs",
    tags=["audit-logs"],
    dependencies=[
        Depends(require_admin),
        Depends(require_permission("audit.view")),
    ],
)


@router.get("", response_model=AuditLogListResponse)
def list_audit_logs(
    db: DbSession,
    actor_id: uuid.UUID | None = Query(default=None),
    action: str | None = Query(default=None, max_length=120),
    entity_type: str | None = Query(default=None, max_length=100),
    entity_id: uuid.UUID | None = Query(default=None),
    created_from: datetime | None = Query(default=None),
    created_to: datetime | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> AuditLogListResponse:
    """Return a filtered page of audit records, newest first."""
    data, pagination = audit_service.list_logs(
        db,
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        created_from=created_from,
        created_to=created_to,
        page=page,
        page_size=page_size,
    )
    return AuditLogListResponse(data=data, pagination=pagination)


@router.get("/{audit_id}", response_model=AuditLogResponse)
def get_audit_log(audit_id: uuid.UUID, db: DbSession) -> AuditLogResponse:
    """Return a single audit record or 404 when it does not exist."""
    data = audit_service.get_log(db, audit_id)
    if data is None:
        raise ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "Audit log not found")
    return AuditLogResponse(data=data, message="Audit log retrieved successfully")
