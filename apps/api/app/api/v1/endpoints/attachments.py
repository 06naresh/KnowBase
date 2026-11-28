"""Authorized ticket attachment upload, listing, metadata, download, and deletion APIs."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Response, UploadFile, status as http_status

from app.api.deps import CurrentAuth, DbSession, require_role
from app.core.file_validation import (
    MAX_ATTACHMENT_SIZE_BYTES,
    safe_content_disposition,
)
from app.schemas.attachment import (
    AttachmentDeletedResponse,
    AttachmentListResponse,
    AttachmentResponse,
)
from app.services import attachments as attachment_service

router = APIRouter(
    prefix="/tickets/{ticket_id}/attachments", tags=["attachments"]
)

Authenticated = Annotated[
    CurrentAuth, Depends(require_role("CUSTOMER", "AGENT", "ADMIN"))
]


@router.post(
    "",
    response_model=AttachmentResponse,
    status_code=http_status.HTTP_201_CREATED,
)
async def upload_attachment(
    ticket_id: uuid.UUID,
    file: Annotated[UploadFile, File()],
    db: DbSession,
    auth: Authenticated,
) -> AttachmentResponse:
    """Upload a validated attachment to a ticket the caller may modify."""
    content = await file.read(MAX_ATTACHMENT_SIZE_BYTES + 1)
    attachment = attachment_service.upload_attachment(
        db,
        ticket_id,
        auth.user.id,
        auth.user.role.name,
        filename=file.filename,
        declared_content_type=file.content_type,
        content=content,
    )
    return AttachmentResponse(
        data=attachment_service.build_attachment_data(attachment),
        message="Attachment uploaded successfully",
    )


@router.get("", response_model=AttachmentListResponse)
def list_attachments(
    ticket_id: uuid.UUID, db: DbSession, auth: Authenticated
) -> AttachmentListResponse:
    """List attachment metadata for an accessible ticket."""
    return AttachmentListResponse(
        data=[
            attachment_service.build_attachment_data(attachment)
            for attachment in attachment_service.list_attachments(
                db, ticket_id, auth.user.id, auth.user.role.name
            )
        ],
        message="Attachments retrieved successfully",
    )


@router.get("/{attachment_id}/download")
def download_attachment(
    ticket_id: uuid.UUID,
    attachment_id: uuid.UUID,
    db: DbSession,
    auth: Authenticated,
) -> Response:
    """Download binary content with safe headers after full authorization."""
    attachment, content = attachment_service.download_attachment(
        db, ticket_id, attachment_id, auth.user.id, auth.user.role.name
    )
    return Response(
        content=content,
        media_type=attachment.content_type,
        headers={
            "Content-Disposition": safe_content_disposition(
                attachment.original_filename
            ),
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
        },
    )


@router.get("/{attachment_id}", response_model=AttachmentResponse)
def get_attachment(
    ticket_id: uuid.UUID,
    attachment_id: uuid.UUID,
    db: DbSession,
    auth: Authenticated,
) -> AttachmentResponse:
    """Return attachment metadata without binary content."""
    attachment = attachment_service.get_attachment_metadata(
        db, ticket_id, attachment_id, auth.user.id, auth.user.role.name
    )
    return AttachmentResponse(
        data=attachment_service.build_attachment_data(attachment),
        message="Attachment retrieved successfully",
    )


@router.delete(
    "/{attachment_id}", response_model=AttachmentDeletedResponse
)
def delete_attachment(
    ticket_id: uuid.UUID,
    attachment_id: uuid.UUID,
    db: DbSession,
    auth: Authenticated,
) -> AttachmentDeletedResponse:
    """Delete an attachment under the uploader/staff policy and record an audit."""
    deleted_id, parent_ticket_id = attachment_service.delete_attachment(
        db, ticket_id, attachment_id, auth.user.id, auth.user.role.name
    )
    return AttachmentDeletedResponse(
        data={"id": deleted_id, "ticket_id": parent_ticket_id, "deleted": True},
        message="Attachment deleted successfully",
    )
