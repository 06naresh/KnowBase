"""Request and response schemas for ticket management endpoints."""

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator

from app.schemas.auth import StrictRequestModel
from app.schemas.user import Pagination

ApprovedTicketStatus = Literal[
    "OPEN",
    "IN_PROGRESS",
    "WAITING_FOR_CUSTOMER",
    "RESOLVED",
    "CLOSED",
]
ApprovedTicketPriority = Literal["LOW", "MEDIUM", "HIGH", "URGENT"]
TicketSortBy = Literal[
    "created_at", "updated_at", "ticket_number", "status", "priority"
]
TicketSortOrder = Literal["asc", "desc"]


class CreateTicketRequest(StrictRequestModel):
    """Customer ticket creation request; ownership comes from authentication."""

    subject: str = Field(min_length=5, max_length=255)
    description: str = Field(min_length=10)
    category_id: uuid.UUID
    priority: ApprovedTicketPriority = "MEDIUM"


class UpdateTicketRequest(StrictRequestModel):
    """Staff-editable ticket fields."""

    subject: str | None = Field(default=None, min_length=5, max_length=255)
    description: str | None = Field(default=None, min_length=10)
    category_id: uuid.UUID | None = None
    priority: ApprovedTicketPriority | None = None

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> "UpdateTicketRequest":
        if not any(
            value is not None
            for value in (
                self.subject,
                self.description,
                self.category_id,
                self.priority,
            )
        ):
            raise ValueError("At least one ticket field is required")
        return self


class TicketStatusUpdateRequest(StrictRequestModel):
    """Authorized staff status-change request."""

    status: ApprovedTicketStatus
    reason: str | None = Field(default=None, max_length=500)


class TicketPriorityUpdateRequest(StrictRequestModel):
    """Authorized staff priority-change request."""

    priority: ApprovedTicketPriority


class TicketReopenRequest(StrictRequestModel):
    """Reopen request with an optional business reason."""

    reason: str | None = Field(default=None, max_length=500)


class PublicMessageRequest(StrictRequestModel):
    """Public conversation reply request."""

    message: str = Field(min_length=1, max_length=10_000)


class InternalNoteRequest(StrictRequestModel):
    """Private internal note request; never returned by customer endpoints."""

    note: str = Field(min_length=1, max_length=10_000)


class AssignmentRequest(StrictRequestModel):
    """Assign or reassign a ticket to an eligible active staff user."""

    assigned_to: uuid.UUID
    assignment_note: str | None = Field(default=None, max_length=1000)


class UserBriefData(BaseModel):
    """Minimal safe user representation embedded in ticket responses."""

    id: uuid.UUID
    first_name: str
    last_name: str | None
    email: str
    role: str


class TicketCategoryData(BaseModel):
    """Ticket category metadata."""

    id: uuid.UUID
    name: str


class AssignmentData(BaseModel):
    """A single assignment record from assignment history."""

    id: uuid.UUID
    assigned_to: uuid.UUID | None
    assigned_to_name: str | None = None
    assigned_by: uuid.UUID
    assigned_by_name: str | None = None
    assigned_at: datetime
    unassigned_at: datetime | None
    assignment_note: str | None


class PublicMessageData(BaseModel):
    """Public ticket conversation message."""

    id: uuid.UUID
    sender_id: uuid.UUID
    sender_name: str
    message: str
    created_at: datetime


class InternalNoteData(BaseModel):
    """Internal note returned only through the internal-note endpoint."""

    id: uuid.UUID
    author_id: uuid.UUID
    author_name: str
    note: str
    created_at: datetime


class StatusHistoryData(BaseModel):
    """Ticket status transition record."""

    id: uuid.UUID
    old_status: str | None
    new_status: str
    changed_by: uuid.UUID
    change_reason: str | None
    created_at: datetime


class FieldChangeData(BaseModel):
    """General ticket field-change record used for priority history."""

    id: uuid.UUID
    field: str
    old_value: str | None
    new_value: str
    changed_by: uuid.UUID
    change_reason: str | None
    created_at: datetime


class AttachmentMetadataData(BaseModel):
    """Attachment metadata only; binary content is excluded."""

    id: uuid.UUID
    original_filename: str
    content_type: str
    file_size: int
    uploaded_by: uuid.UUID
    created_at: datetime


class TicketData(BaseModel):
    """Safe ticket representation."""

    id: uuid.UUID
    ticket_number: int
    subject: str
    description: str
    status: str
    priority: str
    category: TicketCategoryData | None
    customer: UserBriefData
    current_assignment: AssignmentData | None
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None
    closed_at: datetime | None


class TicketDetailData(TicketData):
    """Ticket representation with public conversation and attachment metadata."""

    messages: list[PublicMessageData]
    attachments: list[AttachmentMetadataData]


class TicketCreatedData(BaseModel):
    """Minimal created-ticket response."""

    id: uuid.UUID
    ticket_number: int
    subject: str
    status: str
    priority: str
    created_at: datetime


class TicketHistoryData(BaseModel):
    """Combined ticket lifecycle history."""

    status_changes: list[StatusHistoryData]
    assignment_changes: list[AssignmentData]
    priority_changes: list[FieldChangeData]


class TicketCreatedResponse(BaseModel):
    """Created-ticket envelope."""

    data: TicketCreatedData
    message: str


class TicketResponse(BaseModel):
    """Single-ticket envelope."""

    data: TicketDetailData
    message: str


class TicketListResponse(BaseModel):
    """Paginated ticket list."""

    data: list[TicketData]
    pagination: Pagination


class TicketCategoryListResponse(BaseModel):
    """Active ticket-category options for ticket creation."""

    data: list[TicketCategoryData]
    message: str


class TicketHistoryResponse(BaseModel):
    """Ticket history envelope."""

    data: TicketHistoryData
    message: str


class PublicMessageListResponse(BaseModel):
    """Public message history envelope."""

    data: list[PublicMessageData]
    message: str


class PublicMessageResponse(BaseModel):
    """Created public message envelope."""

    data: PublicMessageData
    message: str


class InternalNoteListResponse(BaseModel):
    """Internal-note history envelope for authorized staff only."""

    data: list[InternalNoteData]
    message: str


class InternalNoteResponse(BaseModel):
    """Created internal-note envelope for authorized staff only."""

    data: InternalNoteData
    message: str


class AssignmentListResponse(BaseModel):
    """Assignment history envelope."""

    data: list[AssignmentData]
    message: str


class AssignmentResponse(BaseModel):
    """Assignment operation envelope."""

    data: AssignmentData
    message: str


class MessageResponse(BaseModel):
    """Generic ticket operation response."""

    data: dict[str, Any]
    message: str
