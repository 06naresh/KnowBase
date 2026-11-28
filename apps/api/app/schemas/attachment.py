"""Response schemas for ticket attachment endpoints."""

import uuid
from datetime import datetime

from pydantic import BaseModel


class AttachmentData(BaseModel):
    """Safe attachment metadata; binary content is never included."""

    id: uuid.UUID
    original_filename: str
    content_type: str
    file_size: int
    uploaded_by: uuid.UUID
    created_at: datetime


class AttachmentListResponse(BaseModel):
    """Attachment metadata list envelope."""

    data: list[AttachmentData]
    message: str


class AttachmentResponse(BaseModel):
    """Single attachment metadata envelope."""

    data: AttachmentData
    message: str


class AttachmentDeletedData(BaseModel):
    """Confirmation that an attachment was removed under the deletion policy."""

    id: uuid.UUID
    ticket_id: uuid.UUID
    deleted: bool = True


class AttachmentDeletedResponse(BaseModel):
    """Attachment deletion envelope."""

    data: AttachmentDeletedData
    message: str
