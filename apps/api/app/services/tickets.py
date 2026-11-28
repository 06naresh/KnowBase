"""Ticket lifecycle, authorization, history, and conversation business rules."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.core.constants import APPROVED_ROLES
from app.core.errors import ApiError, ErrorCode
from app.models import (
    Ticket,
    TicketAssignment,
    TicketCategory,
    TicketInternalNote,
    TicketMessage,
    TicketStatusHistory,
    User,
)
from app.repositories import tickets as ticket_repository
from app.services import notifications as notification_service
from app.schemas.ticket import (
    AssignmentRequest,
    CreateTicketRequest,
    FieldChangeData,
    InternalNoteData,
    PublicMessageData,
    TicketCategoryData,
    TicketData,
    TicketDetailData,
    TicketHistoryData,
    TicketPriorityUpdateRequest,
    TicketReopenRequest,
    TicketStatusUpdateRequest,
    UpdateTicketRequest,
    UserBriefData,
    AssignmentData,
    AttachmentMetadataData,
    StatusHistoryData,
)

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "OPEN": {"IN_PROGRESS"},
    "IN_PROGRESS": {"WAITING_FOR_CUSTOMER", "RESOLVED"},
    "WAITING_FOR_CUSTOMER": {"IN_PROGRESS", "RESOLVED"},
    "RESOLVED": {"CLOSED", "OPEN"},
    "CLOSED": {"OPEN"},
}
CUSTOMER_REOPEN_STATUSES = {"RESOLVED"}

SORT_COLUMNS = {
    "created_at": Ticket.created_at,
    "updated_at": Ticket.updated_at,
    "ticket_number": Ticket.ticket_number,
    "status": Ticket.status,
    "priority": Ticket.priority,
}


def _now() -> datetime:
    return datetime.now(UTC)


def _require_supported_role(role_name: str) -> None:
    if role_name not in APPROVED_ROLES:
        raise ApiError(
            403,
            ErrorCode.PERMISSION_DENIED,
            "This operation is not permitted for the current role",
        )


def _require_staff_role(role_name: str) -> None:
    if role_name not in ("AGENT", "ADMIN"):
        raise ApiError(
            403,
            ErrorCode.PERMISSION_DENIED,
            "Only authorized support staff may perform this operation",
        )


def _ticket_or_404(
    db: Session, ticket_id: uuid.UUID, *, for_update: bool = False
) -> Ticket:
    ticket = ticket_repository.get_ticket(db, ticket_id, for_update=for_update)
    if ticket is None:
        raise ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "Ticket not found")
    return ticket


def _not_found() -> ApiError:
    return ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "Ticket not found")


def _user_name(user: User | None) -> str:
    if user is None:
        return "Unknown user"
    return " ".join(
        part for part in (user.first_name, user.last_name) if part
    ).strip() or user.email


def _user_brief(user: User) -> UserBriefData:
    return UserBriefData(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        role=user.role.name,
    )


def _assignment_data(
    db: Session, assignment: TicketAssignment
) -> AssignmentData:
    assigned_to = (
        db.get(User, assignment.assigned_to)
        if assignment.assigned_to is not None
        else None
    )
    assigned_by = db.get(User, assignment.assigned_by)
    return AssignmentData(
        id=assignment.id,
        assigned_to=assignment.assigned_to,
        assigned_to_name=_user_name(assigned_to) if assigned_to else None,
        assigned_by=assignment.assigned_by,
        assigned_by_name=_user_name(assigned_by),
        assigned_at=assignment.assigned_at,
        unassigned_at=assignment.unassigned_at,
        assignment_note=assignment.assignment_note,
    )


def _public_message_data(db: Session, message: TicketMessage) -> PublicMessageData:
    sender = db.get(User, message.sender_id)
    return PublicMessageData(
        id=message.id,
        sender_id=message.sender_id,
        sender_name=_user_name(sender),
        message=message.message,
        created_at=message.created_at,
    )


def _internal_note_data(db: Session, note: TicketInternalNote) -> InternalNoteData:
    author = db.get(User, note.author_id)
    return InternalNoteData(
        id=note.id,
        author_id=note.author_id,
        author_name=_user_name(author),
        note=note.note,
        created_at=note.created_at,
    )


def build_public_message_data(db: Session, message: TicketMessage) -> PublicMessageData:
    """Public wrapper for building a created-message response."""
    return _public_message_data(db, message)


def build_internal_note_data(db: Session, note: TicketInternalNote) -> InternalNoteData:
    """Public wrapper for building an authorized created-note response."""
    return _internal_note_data(db, note)


def build_assignment_data(db: Session, assignment: TicketAssignment) -> AssignmentData:
    """Public wrapper for building an assignment operation response."""
    return _assignment_data(db, assignment)


def _assert_view_access(
    db: Session, ticket: Ticket, actor_id: uuid.UUID, role_name: str
) -> TicketAssignment | None:
    """Apply customer-ownership and agent queue/assignment filters."""
    _require_supported_role(role_name)
    assignment = ticket_repository.get_active_assignment(db, ticket.id)
    if role_name == "ADMIN":
        return assignment
    if role_name == "CUSTOMER":
        if ticket.customer_id != actor_id:
            raise _not_found()
        return assignment
    if assignment is None or assignment.assigned_to == actor_id:
        return assignment
    raise _not_found()


def _assert_staff_access(
    db: Session,
    ticket: Ticket,
    actor_id: uuid.UUID,
    role_name: str,
    *,
    require_assignment: bool = False,
) -> TicketAssignment | None:
    """Authorize staff operations on a ticket."""
    _require_staff_role(role_name)
    assignment = ticket_repository.get_active_assignment(
        db, ticket.id, for_update=True
    )
    if role_name == "ADMIN":
        return assignment
    if assignment is None:
        if require_assignment:
            raise ApiError(
                403,
                ErrorCode.PERMISSION_DENIED,
                "Accept or assign this ticket before performing this operation",
            )
        return None
    if assignment.assigned_to != actor_id:
        raise _not_found()
    return assignment


def authorize_ticket_view(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> Ticket:
    """Return a ticket only when the current role may view it."""
    ticket = _ticket_or_404(db, ticket_id)
    _assert_view_access(db, ticket, actor_id, role_name)
    return ticket


def authorize_ticket_modification(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    *,
    require_assignment: bool = False,
) -> Ticket:
    """Lock and return a ticket only when the current role may modify it."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    if role_name == "CUSTOMER":
        if ticket.customer_id != actor_id:
            raise _not_found()
        return ticket
    _assert_staff_access(
        db, ticket, actor_id, role_name, require_assignment=require_assignment
    )
    return ticket


def _validate_transition(old_status: str, new_status: str) -> None:
    if new_status not in ALLOWED_TRANSITIONS.get(old_status, set()):
        raise ApiError(
            409,
            ErrorCode.INVALID_STATUS_TRANSITION,
            "The requested ticket status transition is invalid",
        )


def _apply_status(ticket: Ticket, status: str, at: datetime) -> None:
    ticket.status = status
    if status == "RESOLVED":
        ticket.resolved_at = at
        ticket.closed_at = None
    elif status == "CLOSED":
        ticket.closed_at = at
    elif status == "OPEN":
        ticket.resolved_at = None
        ticket.closed_at = None


def _record_status_change(
    db: Session,
    *,
    ticket: Ticket,
    old_status: str,
    new_status: str,
    actor_id: uuid.UUID,
    reason: str | None,
    at: datetime,
) -> None:
    db.add(
        TicketStatusHistory(
            ticket_id=ticket.id,
            old_status=old_status,
            new_status=new_status,
            changed_by=actor_id,
            change_reason=reason,
            created_at=at,
        )
    )


def create_ticket(
    db: Session, actor_id: uuid.UUID, request: CreateTicketRequest
) -> Ticket:
    """Create a ticket owned by the authenticated customer."""
    category = ticket_repository.get_category(db, request.category_id)
    if category is None:
        raise ApiError(422, ErrorCode.VALIDATION_ERROR, "Unknown or inactive category")

    ticket = ticket_repository.create_ticket(
        db,
        customer_id=actor_id,
        category_id=request.category_id,
        subject=request.subject.strip(),
        description=request.description.strip(),
        priority=request.priority,
    )
    ticket_repository.record_ticket_audit(
        db,
        actor_id=actor_id,
        action="TICKET_CREATED",
        ticket_id=ticket.id,
        details={"status": "OPEN", "priority": request.priority},
    )
    notification_service.notify_new_ticket(db, ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


def list_active_categories(db: Session) -> list[TicketCategoryData]:
    """Return safe ticket-category options for authenticated ticket creation."""
    return [
        TicketCategoryData(id=category.id, name=category.name)
        for category in ticket_repository.list_active_categories(db)
    ]


def list_tickets(
    db: Session,
    *,
    actor_id: uuid.UUID,
    role_name: str,
    page: int,
    page_size: int,
    search: str | None,
    status: str | None,
    priority: str | None,
    category_id: uuid.UUID | None,
    assigned_to: uuid.UUID | None,
    created_from: datetime | None,
    created_to: datetime | None,
    sort_by: str,
    sort_order: str,
) -> tuple[list[Ticket], int]:
    """Return only the tickets accessible to the current role."""
    _require_supported_role(role_name)
    customer_id = actor_id if role_name == "CUSTOMER" else None
    agent_id = actor_id if role_name == "AGENT" else None
    return ticket_repository.list_tickets(
        db,
        page=page,
        page_size=page_size,
        search=search,
        status=status,
        priority=priority,
        category_id=category_id,
        assigned_to=assigned_to,
        created_from=created_from,
        created_to=created_to,
        customer_id=customer_id,
        agent_id=agent_id,
        include_unassigned_for_agents=role_name == "AGENT",
        sort_column=SORT_COLUMNS[sort_by],
        descending=sort_order == "desc",
    )


def build_ticket_data(
    db: Session, ticket: Ticket, *, include_details: bool = False
) -> TicketData:
    """Build a safe ticket response without private note content."""
    customer = db.get(User, ticket.customer_id)
    if customer is None:
        raise _not_found()
    category = (
        db.get(TicketCategory, ticket.category_id)
        if ticket.category_id is not None
        else None
    )
    assignment = ticket_repository.get_active_assignment(db, ticket.id)
    common: dict[str, Any] = {
        "id": ticket.id,
        "ticket_number": ticket.ticket_number,
        "subject": ticket.subject,
        "description": ticket.description,
        "status": ticket.status,
        "priority": ticket.priority,
        "category": (
            TicketCategoryData(id=category.id, name=category.name)
            if category is not None
            else None
        ),
        "customer": _user_brief(customer),
        "current_assignment": (
            _assignment_data(db, assignment) if assignment is not None else None
        ),
        "created_at": ticket.created_at,
        "updated_at": ticket.updated_at,
        "resolved_at": ticket.resolved_at,
        "closed_at": ticket.closed_at,
    }
    if not include_details:
        return TicketData(**common)

    messages = [
        _public_message_data(db, message)
        for message in ticket_repository.list_messages(db, ticket.id)
    ]
    attachments = [
        AttachmentMetadataData(
            id=row.id,
            original_filename=row.original_filename,
            content_type=row.content_type,
            file_size=row.file_size,
            uploaded_by=row.uploaded_by,
            created_at=row.created_at,
        )
        for row in ticket_repository.list_attachment_metadata(db, ticket.id)
    ]
    return TicketDetailData(**common, messages=messages, attachments=attachments)


def get_ticket_detail(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> TicketDetailData:
    """Return an authorized ticket with only public conversation content."""
    ticket = _ticket_or_404(db, ticket_id)
    _assert_view_access(db, ticket, actor_id, role_name)
    return build_ticket_data(db, ticket, include_details=True)  # type: ignore[return-value]


def list_public_messages(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> list[PublicMessageData]:
    """List public messages without any internal-note records."""
    ticket = _ticket_or_404(db, ticket_id)
    _assert_view_access(db, ticket, actor_id, role_name)
    return [
        _public_message_data(db, message)
        for message in ticket_repository.list_messages(db, ticket.id)
    ]


def add_public_message(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    message_text: str,
) -> TicketMessage:
    """Add a public reply as the authenticated sender."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    if role_name == "CUSTOMER":
        if ticket.customer_id != actor_id:
            raise _not_found()
    else:
        _assert_staff_access(
            db, ticket, actor_id, role_name, require_assignment=True
        )
    message = ticket_repository.create_message(
        db, ticket.id, actor_id, message_text.strip()
    )
    if role_name in ("AGENT", "ADMIN"):
        notification_service.notify_agent_response(db, ticket)
    db.commit()
    db.refresh(message)
    return message


def list_internal_notes(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> list[InternalNoteData]:
    """List internal notes only for authorized staff."""
    ticket = _ticket_or_404(db, ticket_id)
    _assert_staff_access(
        db, ticket, actor_id, role_name, require_assignment=True
    )
    return [
        _internal_note_data(db, note)
        for note in ticket_repository.list_internal_notes(db, ticket.id)
    ]


def add_internal_note(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    note_text: str,
) -> TicketInternalNote:
    """Create a private internal note as a separate resource."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    _assert_staff_access(
        db, ticket, actor_id, role_name, require_assignment=True
    )
    note = ticket_repository.create_internal_note(
        db, ticket.id, actor_id, note_text.strip()
    )
    db.commit()
    db.refresh(note)
    return note


def update_ticket(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    request: UpdateTicketRequest,
) -> TicketDetailData:
    """Update allowlisted staff fields and record material changes."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    _assert_staff_access(db, ticket, actor_id, role_name)
    values = request.model_dump(exclude_unset=True)
    at = _now()

    if "category_id" in values and values["category_id"] is not None:
        if ticket_repository.get_category(db, values["category_id"]) is None:
            raise ApiError(
                422, ErrorCode.VALIDATION_ERROR, "Unknown or inactive category"
            )
    if "priority" in values and values["priority"] != ticket.priority:
        old_priority = ticket.priority
        ticket.priority = values["priority"]
        ticket_repository.record_ticket_audit(
            db,
            actor_id=actor_id,
            action="TICKET_PRIORITY_CHANGED",
            ticket_id=ticket.id,
            details={
                "old_priority": old_priority,
                "new_priority": values["priority"],
            },
            at=at,
        )
    if "category_id" in values and values["category_id"] != ticket.category_id:
        old_category = str(ticket.category_id) if ticket.category_id else None
        ticket.category_id = values["category_id"]
        ticket_repository.record_ticket_audit(
            db,
            actor_id=actor_id,
            action="TICKET_CATEGORY_CHANGED",
            ticket_id=ticket.id,
            details={
                "old_category_id": old_category,
                "new_category_id": str(values["category_id"])
                if values["category_id"]
                else None,
            },
            at=at,
        )
    if "subject" in values and values["subject"] is not None:
        ticket.subject = values["subject"].strip()
    if "description" in values and values["description"] is not None:
        ticket.description = values["description"].strip()

    db.commit()
    db.refresh(ticket)
    return build_ticket_data(db, ticket, include_details=True)  # type: ignore[return-value]


def change_status(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    request: TicketStatusUpdateRequest,
) -> TicketDetailData:
    """Validate and apply an authorized staff status transition atomically."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    _assert_staff_access(db, ticket, actor_id, role_name)
    old_status = ticket.status
    _validate_transition(old_status, request.status)
    at = _now()
    _apply_status(ticket, request.status, at)
    _record_status_change(
        db,
        ticket=ticket,
        old_status=old_status,
        new_status=request.status,
        actor_id=actor_id,
        reason=request.reason,
        at=at,
    )
    ticket_repository.record_ticket_audit(
        db,
        actor_id=actor_id,
        action="TICKET_STATUS_CHANGED",
        ticket_id=ticket.id,
        details={"old_status": old_status, "new_status": request.status},
        at=at,
    )
    notification_service.notify_status_change(
        db,
        ticket,
        old_status=old_status,
        new_status=request.status,
        actor_id=actor_id,
    )
    db.commit()
    db.refresh(ticket)
    return build_ticket_data(db, ticket, include_details=True)  # type: ignore[return-value]


def change_priority(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    request: TicketPriorityUpdateRequest,
) -> TicketDetailData:
    """Change priority through authorized staff and record the audit event."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    _assert_staff_access(db, ticket, actor_id, role_name)
    old_priority = ticket.priority
    ticket.priority = request.priority
    ticket_repository.record_ticket_audit(
        db,
        actor_id=actor_id,
        action="TICKET_PRIORITY_CHANGED",
        ticket_id=ticket.id,
        details={
            "old_priority": old_priority,
            "new_priority": request.priority,
        },
    )
    db.commit()
    db.refresh(ticket)
    return build_ticket_data(db, ticket, include_details=True)  # type: ignore[return-value]


def reopen_ticket(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    request: TicketReopenRequest,
) -> TicketDetailData:
    """Reopen an eligible ticket under the role-specific reopening policy."""
    _require_supported_role(role_name)
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    old_status = ticket.status

    if role_name == "CUSTOMER":
        if ticket.customer_id != actor_id:
            raise _not_found()
        if old_status not in CUSTOMER_REOPEN_STATUSES:
            raise ApiError(
                403,
                ErrorCode.PERMISSION_DENIED,
                "This ticket is not eligible for customer reopening",
            )
    else:
        _assert_staff_access(db, ticket, actor_id, role_name)
    _validate_transition(old_status, "OPEN")

    at = _now()
    _apply_status(ticket, "OPEN", at)
    _record_status_change(
        db,
        ticket=ticket,
        old_status=old_status,
        new_status="OPEN",
        actor_id=actor_id,
        reason=request.reason,
        at=at,
    )
    ticket_repository.record_ticket_audit(
        db,
        actor_id=actor_id,
        action="TICKET_REOPENED",
        ticket_id=ticket.id,
        details={"old_status": old_status, "new_status": "OPEN"},
        at=at,
    )
    notification_service.notify_status_change(
        db,
        ticket,
        old_status=old_status,
        new_status="OPEN",
        actor_id=actor_id,
    )
    db.commit()
    db.refresh(ticket)
    return build_ticket_data(db, ticket, include_details=True)  # type: ignore[return-value]


def _require_assignee(db: Session, assignee_id: uuid.UUID) -> User:
    user = db.get(User, assignee_id)
    if (
        user is None
        or not user.is_active
        or user.deleted_at is not None
        or user.role.name not in ("AGENT", "ADMIN")
    ):
        raise ApiError(
            422,
            ErrorCode.VALIDATION_ERROR,
            "The assignee must be an active agent or administrator",
        )
    return user


def accept_ticket(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> TicketAssignment:
    """Allow an agent to accept an unassigned ticket."""
    if role_name != "AGENT":
        raise ApiError(
            403,
            ErrorCode.PERMISSION_DENIED,
            "Only agents may accept tickets",
        )
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    active = ticket_repository.get_active_assignment(db, ticket.id, for_update=True)
    if active is not None:
        if active.assigned_to == actor_id:
            raise ApiError(
                409,
                ErrorCode.RESOURCE_CONFLICT,
                "The ticket is already assigned to this agent",
            )
        raise _not_found()

    at = _now()
    assignment = ticket_repository.create_assignment(
        db,
        ticket_id=ticket.id,
        assigned_to=actor_id,
        assigned_by=actor_id,
        assignment_note="Ticket accepted by agent",
        at=at,
    )
    ticket_repository.record_ticket_audit(
        db,
        actor_id=actor_id,
        action="TICKET_ACCEPTED",
        ticket_id=ticket.id,
        details={"assigned_to": str(actor_id)},
        at=at,
    )
    db.commit()
    db.refresh(assignment)
    return assignment


def list_assignments(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> list[TicketAssignment]:
    """Return assignment history for authorized staff."""
    ticket = _ticket_or_404(db, ticket_id)
    _assert_staff_access(db, ticket, actor_id, role_name)
    return ticket_repository.list_assignments(db, ticket.id)


def assign_ticket(
    db: Session,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID,
    role_name: str,
    request: AssignmentRequest,
) -> TicketAssignment:
    """Assign or reassign a ticket while preserving the previous record."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    _assert_staff_access(db, ticket, actor_id, role_name)
    _require_assignee(db, request.assigned_to)
    at = _now()
    active = ticket_repository.get_active_assignment(db, ticket.id, for_update=True)
    if active is not None:
        ticket_repository.close_active_assignment(db, active, at)
    assignment = ticket_repository.create_assignment(
        db,
        ticket_id=ticket.id,
        assigned_to=request.assigned_to,
        assigned_by=actor_id,
        assignment_note=request.assignment_note,
        at=at,
    )
    ticket_repository.record_ticket_audit(
        db,
        actor_id=actor_id,
        action="TICKET_ASSIGNED",
        ticket_id=ticket.id,
        details={"assigned_to": str(request.assigned_to)},
        at=at,
    )
    notification_service.notify_assignment(db, ticket, request.assigned_to)
    db.commit()
    db.refresh(assignment)
    return assignment


def unassign_ticket(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> TicketAssignment:
    """Close the active assignment record without deleting history."""
    ticket = _ticket_or_404(db, ticket_id, for_update=True)
    _assert_staff_access(db, ticket, actor_id, role_name)
    active = ticket_repository.get_active_assignment(db, ticket.id, for_update=True)
    if active is None:
        raise ApiError(
            409, ErrorCode.RESOURCE_CONFLICT, "The ticket has no active assignment"
        )
    at = _now()
    ticket_repository.close_active_assignment(db, active, at)
    ticket_repository.record_ticket_audit(
        db,
        actor_id=actor_id,
        action="TICKET_UNASSIGNED",
        ticket_id=ticket.id,
        details={"previous_assignee": str(active.assigned_to)},
        at=at,
    )
    db.commit()
    db.refresh(active)
    return active


def build_ticket_history(
    db: Session, ticket_id: uuid.UUID, actor_id: uuid.UUID, role_name: str
) -> TicketHistoryData:
    """Build combined status, assignment, and priority history."""
    ticket = _ticket_or_404(db, ticket_id)
    _assert_view_access(db, ticket, actor_id, role_name)
    priority_changes: list[FieldChangeData] = []
    for event in ticket_repository.list_priority_changes(db, ticket.id):
        details = event.details or {}
        changed_by = event.actor_id or ticket.customer_id
        priority_changes.append(
            FieldChangeData(
                id=event.id,
                field="priority",
                old_value=details.get("old_priority"),
                new_value=str(details.get("new_priority") or ""),
                changed_by=changed_by,
                change_reason=None,
                created_at=event.created_at,
            )
        )
    return TicketHistoryData(
        status_changes=[
            StatusHistoryData(
                id=entry.id,
                old_status=entry.old_status,
                new_status=entry.new_status,
                changed_by=entry.changed_by,
                change_reason=entry.change_reason,
                created_at=entry.created_at,
            )
            for entry in ticket_repository.list_status_history(db, ticket.id)
        ],
        assignment_changes=[
            _assignment_data(db, entry)
            for entry in ticket_repository.list_assignments(db, ticket.id)
        ],
        priority_changes=priority_changes,
    )
