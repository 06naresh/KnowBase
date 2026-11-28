"""Ticket creation, retrieval, lifecycle, message, note, and assignment APIs."""

import uuid
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status as http_status

from app.api.deps import (
    CurrentAuth,
    CurrentAuthDependency,
    DbSession,
    require_permission,
    require_role,
)
from app.schemas.ticket import (
    ApprovedTicketPriority,
    ApprovedTicketStatus,
    AssignmentListResponse,
    AssignmentRequest,
    AssignmentResponse,
    CreateTicketRequest,
    InternalNoteListResponse,
    InternalNoteRequest,
    InternalNoteResponse,
    PublicMessageListResponse,
    PublicMessageRequest,
    PublicMessageResponse,
    TicketCreatedResponse,
    TicketDetailData,
    TicketHistoryResponse,
    TicketListResponse,
    TicketPriorityUpdateRequest,
    TicketReopenRequest,
    TicketResponse,
    TicketSortBy,
    TicketSortOrder,
    TicketStatusUpdateRequest,
    UpdateTicketRequest,
)
from app.schemas.user import Pagination
from app.services import tickets as ticket_service

router = APIRouter(prefix="/tickets", tags=["tickets"])

Authenticated = Annotated[
    CurrentAuth, Depends(require_role("CUSTOMER", "AGENT", "ADMIN"))
]
TicketCreator = Annotated[CurrentAuth, Depends(require_permission("ticket.create"))]
Staff = Annotated[CurrentAuth, Depends(require_role("AGENT", "ADMIN"))]
Agent = Annotated[CurrentAuth, Depends(require_role("AGENT"))]


def _ticket_response(ticket: TicketDetailData, message: str) -> TicketResponse:
    return TicketResponse(data=ticket, message=message)


@router.post(
    "",
    response_model=TicketCreatedResponse,
    status_code=http_status.HTTP_201_CREATED,
)
def create_ticket(
    request: CreateTicketRequest, db: DbSession, auth: TicketCreator
) -> TicketCreatedResponse:
    """Create a ticket owned by the authenticated user."""
    ticket = ticket_service.create_ticket(db, auth.user.id, request)
    return TicketCreatedResponse(
        data={
            "id": ticket.id,
            "ticket_number": ticket.ticket_number,
            "subject": ticket.subject,
            "status": ticket.status,
            "priority": ticket.priority,
            "created_at": ticket.created_at,
        },
        message="Ticket created successfully",
    )


@router.get("", response_model=TicketListResponse)
def list_tickets(
    db: DbSession,
    auth: Authenticated,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=255),
    status_filter: ApprovedTicketStatus | None = Query(default=None, alias="status"),
    priority: ApprovedTicketPriority | None = None,
    category_id: uuid.UUID | None = None,
    assigned_to: uuid.UUID | None = None,
    created_from: datetime | None = None,
    created_to: datetime | None = None,
    sort_by: TicketSortBy = "created_at",
    sort_order: TicketSortOrder = "desc",
) -> TicketListResponse:
    """List tickets using backend-enforced role and ownership filters."""
    tickets, total = ticket_service.list_tickets(
        db,
        actor_id=auth.user.id,
        role_name=auth.user.role.name,
        page=page,
        page_size=page_size,
        search=search,
        status=status_filter,
        priority=priority,
        category_id=category_id,
        assigned_to=assigned_to,
        created_from=created_from,
        created_to=created_to,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return TicketListResponse(
        data=[ticket_service.build_ticket_data(db, ticket) for ticket in tickets],
        pagination=Pagination(
            page=page,
            page_size=page_size,
            total_items=total,
            total_pages=(total + page_size - 1) // page_size,
        ),
    )


@router.get("/{ticket_id}", response_model=TicketResponse)
def get_ticket(
    ticket_id: uuid.UUID, db: DbSession, auth: Authenticated
) -> TicketResponse:
    """Return an authorized ticket with public conversation content only."""
    return _ticket_response(
        ticket_service.get_ticket_detail(
            db, ticket_id, auth.user.id, auth.user.role.name
        ),
        "Ticket retrieved successfully",
    )


@router.patch("/{ticket_id}", response_model=TicketResponse)
def update_ticket(
    ticket_id: uuid.UUID,
    request: UpdateTicketRequest,
    db: DbSession,
    auth: Staff,
) -> TicketResponse:
    """Update allowlisted ticket fields as authorized support staff."""
    return _ticket_response(
        ticket_service.update_ticket(
            db, ticket_id, auth.user.id, auth.user.role.name, request
        ),
        "Ticket updated successfully",
    )


@router.patch(
    "/{ticket_id}/status",
    response_model=TicketResponse,
    dependencies=[Depends(require_permission("ticket.update_status"))],
)
def change_status(
    ticket_id: uuid.UUID,
    request: TicketStatusUpdateRequest,
    db: DbSession,
    auth: Staff,
) -> TicketResponse:
    """Apply a validated staff status transition."""
    return _ticket_response(
        ticket_service.change_status(
            db, ticket_id, auth.user.id, auth.user.role.name, request
        ),
        "Ticket status updated successfully",
    )


@router.patch("/{ticket_id}/priority", response_model=TicketResponse)
def change_priority(
    ticket_id: uuid.UUID,
    request: TicketPriorityUpdateRequest,
    db: DbSession,
    auth: Staff,
) -> TicketResponse:
    """Change ticket priority as authorized support staff."""
    return _ticket_response(
        ticket_service.change_priority(
            db, ticket_id, auth.user.id, auth.user.role.name, request
        ),
        "Ticket priority updated successfully",
    )


@router.post("/{ticket_id}/reopen", response_model=TicketResponse)
def reopen_ticket(
    ticket_id: uuid.UUID,
    request: TicketReopenRequest,
    db: DbSession,
    auth: Authenticated,
) -> TicketResponse:
    """Reopen an eligible ticket under the role-specific policy."""
    return _ticket_response(
        ticket_service.reopen_ticket(
            db, ticket_id, auth.user.id, auth.user.role.name, request
        ),
        "Ticket reopened successfully",
    )


@router.get("/{ticket_id}/history", response_model=TicketHistoryResponse)
def get_history(
    ticket_id: uuid.UUID, db: DbSession, auth: Authenticated
) -> TicketHistoryResponse:
    """Return status, assignment, and priority history for a visible ticket."""
    return TicketHistoryResponse(
        data=ticket_service.build_ticket_history(
            db, ticket_id, auth.user.id, auth.user.role.name
        ),
        message="Ticket history retrieved successfully",
    )


@router.get("/{ticket_id}/messages", response_model=PublicMessageListResponse)
def list_messages(
    ticket_id: uuid.UUID, db: DbSession, auth: Authenticated
) -> PublicMessageListResponse:
    """List public messages; internal notes are never included."""
    return PublicMessageListResponse(
        data=ticket_service.list_public_messages(
            db, ticket_id, auth.user.id, auth.user.role.name
        ),
        message="Public messages retrieved successfully",
    )


@router.post(
    "/{ticket_id}/messages",
    response_model=PublicMessageResponse,
    status_code=http_status.HTTP_201_CREATED,
)
def add_message(
    ticket_id: uuid.UUID,
    request: PublicMessageRequest,
    db: DbSession,
    auth: Authenticated,
) -> PublicMessageResponse:
    """Add a public reply derived from the authenticated sender."""
    message = ticket_service.add_public_message(
        db, ticket_id, auth.user.id, auth.user.role.name, request.message
    )
    return PublicMessageResponse(
        data=ticket_service.build_public_message_data(db, message),
        message="Message added successfully",
    )


@router.get(
    "/{ticket_id}/internal-notes",
    response_model=InternalNoteListResponse,
    dependencies=[Depends(require_permission("ticket.internal_note"))],
)
def list_internal_notes(
    ticket_id: uuid.UUID, db: DbSession, auth: Staff
) -> InternalNoteListResponse:
    """List private notes for authorized agents and administrators only."""
    return InternalNoteListResponse(
        data=ticket_service.list_internal_notes(
            db, ticket_id, auth.user.id, auth.user.role.name
        ),
        message="Internal notes retrieved successfully",
    )


@router.post(
    "/{ticket_id}/internal-notes",
    response_model=InternalNoteResponse,
    status_code=http_status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("ticket.internal_note"))],
)
def add_internal_note(
    ticket_id: uuid.UUID,
    request: InternalNoteRequest,
    db: DbSession,
    auth: Staff,
) -> InternalNoteResponse:
    """Create a private note as a resource separate from public messages."""
    note = ticket_service.add_internal_note(
        db, ticket_id, auth.user.id, auth.user.role.name, request.note
    )
    return InternalNoteResponse(
        data=ticket_service.build_internal_note_data(db, note),
        message="Internal note added successfully",
    )


@router.get(
    "/{ticket_id}/assignments",
    response_model=AssignmentListResponse,
    dependencies=[Depends(require_permission("ticket.assign"))],
)
def list_assignments(
    ticket_id: uuid.UUID, db: DbSession, auth: Staff
) -> AssignmentListResponse:
    """Return assignment history for authorized support staff."""
    return AssignmentListResponse(
        data=[
            ticket_service.build_assignment_data(db, assignment)
            for assignment in ticket_service.list_assignments(
                db, ticket_id, auth.user.id, auth.user.role.name
            )
        ],
        message="Assignment history retrieved successfully",
    )


@router.post(
    "/{ticket_id}/assignments",
    response_model=AssignmentResponse,
    status_code=http_status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("ticket.assign"))],
)
def assign_ticket(
    ticket_id: uuid.UUID,
    request: AssignmentRequest,
    db: DbSession,
    auth: Staff,
) -> AssignmentResponse:
    """Assign or reassign a ticket while preserving previous assignments."""
    assignment = ticket_service.assign_ticket(
        db, ticket_id, auth.user.id, auth.user.role.name, request
    )
    return AssignmentResponse(
        data=ticket_service.build_assignment_data(db, assignment),
        message="Ticket assigned successfully",
    )


@router.delete(
    "/{ticket_id}/assignments/current",
    response_model=AssignmentResponse,
    dependencies=[Depends(require_permission("ticket.assign"))],
)
def unassign_ticket(
    ticket_id: uuid.UUID, db: DbSession, auth: Staff
) -> AssignmentResponse:
    """Close the active assignment record without deleting history."""
    assignment = ticket_service.unassign_ticket(
        db, ticket_id, auth.user.id, auth.user.role.name
    )
    return AssignmentResponse(
        data=ticket_service.build_assignment_data(db, assignment),
        message="Ticket unassigned successfully",
    )


@router.post(
    "/{ticket_id}/assignments/accept",
    response_model=AssignmentResponse,
    status_code=http_status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("ticket.assign"))],
)
def accept_ticket(
    ticket_id: uuid.UUID, db: DbSession, auth: Agent
) -> AssignmentResponse:
    """Allow an agent to accept an unassigned ticket."""
    assignment = ticket_service.accept_ticket(
        db, ticket_id, auth.user.id, auth.user.role.name
    )
    return AssignmentResponse(
        data=ticket_service.build_assignment_data(db, assignment),
        message="Ticket accepted successfully",
    )
