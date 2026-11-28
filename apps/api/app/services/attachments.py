"""Attachment authorization, validation, lifecycle, and audit business rules."""

import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.core.errors import ApiError, ErrorCode
from app.core.file_validation import (
    MAX_ATTACHMENT_SIZE_BYTES,
    ValidatedUpload,
    validate_upload,
)
from app.repositories import attachments as attachment_repository
from app.repositories import tickets as ticket_repository
from app.schemas.attachment import AttachmentData
from app.services import tickets as ticket_service
from app.services.attachment_storage import AttachmentStorage, attachment_storage

MAX_ATTACHMENTS_PER_TICKET = 3


def _not_found() -> ApiError:
    return ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "Attachment not found")


def _storage_key(attachment: Any) -> uuid.UUID:
    try:
        return uuid.UUID(str(attachment.stored_filename))
    except ValueError as exc:
        raise ApiError(
            500,
            ErrorCode.ATTACHMENT_STORAGE_ERROR,
            "The stored attachment key is invalid",
        ) from exc


def build_attachment_data(attachment: Any) -> AttachmentData:
    """Build safe attachment metadata without binary content."""
    return AttachmentData(
        id=attachment.id,
        original_filename=attachment.original_filename,
        content_type=attachment.content_type,
        file_size=attachment.file_size,
        uploaded_by=attachment.uploaded_by,
        created_at=attachment.created_at,
    )


def list_attachments(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> list[Any]:
    """List metadata only for a ticket the caller may view."""
    ticket_service.authorize_ticket_view(db, ticket_id, actor_id, role_name)
    return ticket_repository.list_attachment_metadata(db, ticket_id)


def get_attachment_metadata(
    db: Session,
    ticket_id: uuid.UUID,
    attachment_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
) -> Any:
    """Return attachment metadata only after ticket and attachment checks."""
    ticket_service.authorize_ticket_view(db, ticket_id, actor_id, role_name)
    attachment = attachment_repository.get_for_ticket(db, ticket_id, attachment_id)
    if attachment is None:
        raise _not_found()
    return attachment


def download_attachment(
    db: Session,
    ticket_id: uuid.UUID,
    attachment_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    *,
    storage: AttachmentStorage = attachment_storage,
) -> tuple[Any, bytes]:
    """Authorize ticket access before retrieving binary content."""
    ticket_service.authorize_ticket_view(db, ticket_id, actor_id, role_name)
    attachment = attachment_repository.get_for_ticket(db, ticket_id, attachment_id)
    if attachment is None:
        raise _not_found()
    content = storage.retrieve(db, storage_key=_storage_key(attachment))
    if content is None:
        raise ApiError(
            500,
            ErrorCode.ATTACHMENT_STORAGE_ERROR,
            "The attachment content is unavailable",
        )
    return attachment, content


def upload_attachment(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    *,
    filename: str | None,
    declared_content_type: str | None,
    content: bytes,
    storage: AttachmentStorage = attachment_storage,
) -> Any:
    """Validate and store an attachment atomically under the ticket policy."""
    ticket = ticket_service.authorize_ticket_modification(
        db, ticket_id, actor_id, role_name, require_assignment=True
    )
    if attachment_repository.count_for_ticket(db, ticket.id) >= MAX_ATTACHMENTS_PER_TICKET:
        raise ApiError(
            409,
            ErrorCode.ATTACHMENT_LIMIT_REACHED,
            "A ticket may have at most three attachments",
        )

    upload: ValidatedUpload = validate_upload(
        filename=filename,
        declared_content_type=declared_content_type,
        content=content,
    )
    try:
        storage_key = storage.save(
            db, upload=upload, ticket_id=ticket.id, uploaded_by=actor_id
        )
        attachment = attachment_repository.get_by_storage_key(db, storage_key)
        if attachment is None:
            raise RuntimeError("Stored attachment metadata was not found")
        attachment_repository.record_attachment_audit(
            db,
            actor_id=actor_id,
            action="TICKET_ATTACHMENT_UPLOADED",
            attachment_id=attachment.id,
            ticket_id=ticket.id,
            original_filename=upload.original_filename,
            file_size=upload.file_size,
        )
        db.commit()
        db.refresh(attachment)
        return attachment
    except ApiError:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise ApiError(
            500,
            ErrorCode.ATTACHMENT_STORAGE_ERROR,
            "The attachment could not be stored",
        ) from exc


def delete_attachment(
    db: Session,
    ticket_id: uuid.UUID,
    attachment_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    *,
    storage: AttachmentStorage = attachment_storage,
) -> tuple[uuid.UUID, uuid.UUID]:
    """Delete an attachment only for the uploader or authorized staff."""
    ticket = ticket_service.authorize_ticket_view(db, ticket_id, actor_id, role_name)
    attachment = attachment_repository.get_for_ticket(
        db, ticket_id, attachment_id, for_update=True
    )
    if attachment is None:
        raise _not_found()

    if role_name == "CUSTOMER":
        if ticket.customer_id != actor_id or attachment.uploaded_by != actor_id:
            raise ApiError(
                403,
                ErrorCode.PERMISSION_DENIED,
                "Only the uploader or authorized staff may delete this attachment",
            )
    else:
        ticket_service.authorize_ticket_modification(
            db, ticket_id, actor_id, role_name, require_assignment=True
        )

    try:
        removed = storage.delete(db, storage_key=_storage_key(attachment))
        if not removed:
            raise _not_found()
        attachment_repository.record_attachment_audit(
            db,
            actor_id=actor_id,
            action="TICKET_ATTACHMENT_DELETED",
            attachment_id=attachment_id,
            ticket_id=ticket_id,
            original_filename=attachment.original_filename,
            file_size=attachment.file_size,
        )
        db.commit()
        return attachment_id, ticket_id
    except ApiError:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise ApiError(
            500,
            ErrorCode.ATTACHMENT_STORAGE_ERROR,
            "The attachment could not be deleted",
        ) from exc
