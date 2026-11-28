"""Data-access helpers for BYTEA-backed ticket attachments."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import AuditLog, TicketAttachment


def count_for_ticket(db: Session, ticket_id: uuid.UUID) -> int:
    """Count current attachments for a ticket."""
    statement = (
        select(func.count())
        .select_from(TicketAttachment)
        .where(TicketAttachment.ticket_id == ticket_id)
    )
    return int(db.scalar(statement) or 0)


def get_by_storage_key(
    db: Session, storage_key: uuid.UUID, *, for_update: bool = False
) -> TicketAttachment | None:
    """Find an attachment by its internal UUID storage key."""
    statement = select(TicketAttachment).where(
        TicketAttachment.stored_filename == str(storage_key)
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def get_for_ticket(
    db: Session,
    ticket_id: uuid.UUID,
    attachment_id: uuid.UUID,
    *,
    for_update: bool = False,
) -> TicketAttachment | None:
    """Find an attachment only when it belongs to the requested ticket."""
    statement = select(TicketAttachment).where(
        TicketAttachment.id == attachment_id,
        TicketAttachment.ticket_id == ticket_id,
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def create(
    db: Session,
    *,
    storage_key: uuid.UUID,
    ticket_id: uuid.UUID,
    uploaded_by: uuid.UUID,
    original_filename: str,
    content_type: str,
    file_size: int,
    content: bytes,
) -> TicketAttachment:
    """Insert attachment metadata and BYTEA content in the current transaction."""
    attachment = TicketAttachment(
        id=storage_key,
        ticket_id=ticket_id,
        uploaded_by=uploaded_by,
        original_filename=original_filename,
        stored_filename=str(storage_key),
        content_type=content_type,
        file_size=file_size,
        file_data=content,
    )
    db.add(attachment)
    db.flush()
    return attachment


def delete(db: Session, attachment: TicketAttachment) -> None:
    """Remove an attachment that passed the deletion policy checks."""
    db.delete(attachment)
    db.flush()


def record_attachment_audit(
    db: Session,
    *,
    actor_id: uuid.UUID,
    action: str,
    attachment_id: uuid.UUID,
    ticket_id: uuid.UUID,
    original_filename: str,
    file_size: int,
    at: datetime | None = None,
) -> None:
    """Record attachment lifecycle events without logging file contents."""
    details: dict[str, Any] = {
        "attachment_id": str(attachment_id),
        "ticket_id": str(ticket_id),
        "original_filename": original_filename,
        "file_size": file_size,
    }
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            entity_type="TICKET_ATTACHMENT",
            entity_id=attachment_id,
            details=details,
            created_at=at or datetime.now(UTC),
        )
    )
