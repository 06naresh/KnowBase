"""Data-access helpers for tickets, messages, notes, assignments, and history."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session, defer

from app.models import (
    AuditLog,
    Ticket,
    TicketAssignment,
    TicketAttachment,
    TicketCategory,
    TicketInternalNote,
    TicketMessage,
    TicketStatusHistory,
)


def get_ticket(
    db: Session, ticket_id: uuid.UUID, *, for_update: bool = False
) -> Ticket | None:
    """Find a ticket by ID, optionally locking it for a state change."""
    statement = select(Ticket).where(Ticket.id == ticket_id)
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def get_category(
    db: Session, category_id: uuid.UUID, *, active_only: bool = True
) -> TicketCategory | None:
    """Find a ticket category, optionally requiring it to be active."""
    statement = select(TicketCategory).where(TicketCategory.id == category_id)
    if active_only:
        statement = statement.where(TicketCategory.is_active.is_(True))
    return db.scalar(statement)


def list_active_categories(db: Session) -> list[TicketCategory]:
    """Return active ticket categories in a stable display order."""
    return list(
        db.scalars(
            select(TicketCategory)
            .where(TicketCategory.is_active.is_(True))
            .order_by(TicketCategory.name, TicketCategory.id)
        ).all()
    )


def get_active_assignment(
    db: Session, ticket_id: uuid.UUID, *, for_update: bool = False
) -> TicketAssignment | None:
    """Return the currently active assignment for a ticket."""
    statement = (
        select(TicketAssignment)
        .where(
            TicketAssignment.ticket_id == ticket_id,
            TicketAssignment.unassigned_at.is_(None),
        )
        .order_by(TicketAssignment.assigned_at.desc())
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalars(statement).first()


def create_ticket(
    db: Session,
    *,
    customer_id: uuid.UUID,
    category_id: uuid.UUID,
    subject: str,
    description: str,
    priority: str,
) -> Ticket:
    """Insert a new ticket and flush so the database sequence assigns a number."""
    ticket = Ticket(
        customer_id=customer_id,
        category_id=category_id,
        subject=subject,
        description=description,
        status="OPEN",
        priority=priority,
    )
    db.add(ticket)
    db.flush()
    return ticket


def list_tickets(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
    status: str | None,
    priority: str | None,
    category_id: uuid.UUID | None,
    assigned_to: uuid.UUID | None,
    created_from: datetime | None,
    created_to: datetime | None,
    customer_id: uuid.UUID | None,
    agent_id: uuid.UUID | None,
    include_unassigned_for_agents: bool,
    sort_column: Any,
    descending: bool,
) -> tuple[list[Ticket], int]:
    """Return a role-filtered, sorted page of tickets and the pre-page total."""
    active_assignment = (
        select(TicketAssignment)
        .where(TicketAssignment.unassigned_at.is_(None))
        .subquery("active_assignment")
    )

    conditions = []
    if search:
        pattern = f"%{search}%"
        conditions.append(
            or_(
                Ticket.subject.ilike(pattern),
                Ticket.description.ilike(pattern),
                cast(Ticket.ticket_number, String).ilike(pattern),
            )
        )
    if status is not None:
        conditions.append(Ticket.status == status)
    if priority is not None:
        conditions.append(Ticket.priority == priority)
    if category_id is not None:
        conditions.append(Ticket.category_id == category_id)
    if assigned_to is not None:
        conditions.append(active_assignment.c.assigned_to == assigned_to)
    if created_from is not None:
        conditions.append(Ticket.created_at >= created_from)
    if created_to is not None:
        conditions.append(Ticket.created_at <= created_to)

    if customer_id is not None:
        conditions.append(Ticket.customer_id == customer_id)
    elif agent_id is not None:
        agent_condition = active_assignment.c.assigned_to == agent_id
        if include_unassigned_for_agents:
            agent_condition = or_(
                agent_condition, active_assignment.c.ticket_id.is_(None)
            )
        conditions.append(agent_condition)

    base = (
        select(Ticket)
        .outerjoin(
            active_assignment, active_assignment.c.ticket_id == Ticket.id
        )
        .where(*conditions)
    )
    total_statement = (
        select(func.count())
        .select_from(Ticket)
        .outerjoin(
            active_assignment, active_assignment.c.ticket_id == Ticket.id
        )
        .where(*conditions)
    )
    total = int(db.scalar(total_statement) or 0)

    ordering = sort_column.desc() if descending else sort_column.asc()
    tickets = list(
        db.scalars(
            base.order_by(ordering, Ticket.id).offset((page - 1) * page_size).limit(page_size)
        ).all()
    )
    return tickets, total


def list_messages(db: Session, ticket_id: uuid.UUID) -> list[TicketMessage]:
    """Return only public ticket messages in chronological order."""
    return list(
        db.scalars(
            select(TicketMessage)
            .where(TicketMessage.ticket_id == ticket_id)
            .order_by(TicketMessage.created_at, TicketMessage.id)
        ).all()
    )


def create_message(
    db: Session, ticket_id: uuid.UUID, sender_id: uuid.UUID, message: str
) -> TicketMessage:
    """Insert a public ticket message."""
    ticket_message = TicketMessage(
        ticket_id=ticket_id, sender_id=sender_id, message=message
    )
    db.add(ticket_message)
    db.flush()
    return ticket_message


def list_internal_notes(
    db: Session, ticket_id: uuid.UUID
) -> list[TicketInternalNote]:
    """Return internal notes for authorized staff endpoints only."""
    return list(
        db.scalars(
            select(TicketInternalNote)
            .where(TicketInternalNote.ticket_id == ticket_id)
            .order_by(TicketInternalNote.created_at, TicketInternalNote.id)
        ).all()
    )


def create_internal_note(
    db: Session, ticket_id: uuid.UUID, author_id: uuid.UUID, note: str
) -> TicketInternalNote:
    """Insert an internal note as a separate private resource."""
    internal_note = TicketInternalNote(
        ticket_id=ticket_id, author_id=author_id, note=note
    )
    db.add(internal_note)
    db.flush()
    return internal_note


def list_assignments(
    db: Session, ticket_id: uuid.UUID
) -> list[TicketAssignment]:
    """Return the complete assignment history for a ticket."""
    return list(
        db.scalars(
            select(TicketAssignment)
            .where(TicketAssignment.ticket_id == ticket_id)
            .order_by(TicketAssignment.assigned_at.desc(), TicketAssignment.id)
        ).all()
    )


def close_active_assignment(
    db: Session, assignment: TicketAssignment, at: datetime
) -> None:
    """Close an assignment record without deleting its history."""
    assignment.unassigned_at = at


def create_assignment(
    db: Session,
    *,
    ticket_id: uuid.UUID,
    assigned_to: uuid.UUID | None,
    assigned_by: uuid.UUID,
    assignment_note: str | None,
    at: datetime,
) -> TicketAssignment:
    """Create an assignment record; unassign operations use a null assignee."""
    assignment = TicketAssignment(
        ticket_id=ticket_id,
        assigned_to=assigned_to,
        assigned_by=assigned_by,
        assigned_at=at,
        assignment_note=assignment_note,
    )
    db.add(assignment)
    db.flush()
    return assignment


def list_status_history(
    db: Session, ticket_id: uuid.UUID
) -> list[TicketStatusHistory]:
    """Return all status transitions for a ticket."""
    return list(
        db.scalars(
            select(TicketStatusHistory)
            .where(TicketStatusHistory.ticket_id == ticket_id)
            .order_by(
                TicketStatusHistory.created_at, TicketStatusHistory.id
            )
        ).all()
    )


def list_priority_changes(
    db: Session, ticket_id: uuid.UUID
) -> list[AuditLog]:
    """Return priority-change audit records recorded for a ticket."""
    return list(
        db.scalars(
            select(AuditLog)
            .where(
                AuditLog.entity_type == "TICKET",
                AuditLog.entity_id == ticket_id,
                AuditLog.action == "TICKET_PRIORITY_CHANGED",
            )
            .order_by(AuditLog.created_at, AuditLog.id)
        ).all()
    )


def list_attachment_metadata(
    db: Session, ticket_id: uuid.UUID
) -> list[TicketAttachment]:
    """Return attachment metadata without loading binary file content."""
    return list(
        db.scalars(
            select(TicketAttachment)
            .options(defer(TicketAttachment.file_data))
            .where(TicketAttachment.ticket_id == ticket_id)
            .order_by(TicketAttachment.created_at, TicketAttachment.id)
        ).all()
    )


def record_ticket_audit(
    db: Session,
    *,
    actor_id: uuid.UUID,
    action: str,
    ticket_id: uuid.UUID,
    details: dict[str, Any] | None = None,
    at: datetime | None = None,
) -> None:
    """Append a ticket audit event without storing secrets or private note content."""
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            entity_type="TICKET",
            entity_id=ticket_id,
            details={"ticket_id": str(ticket_id), **(details or {})},
            created_at=at or datetime.now(UTC),
        )
    )
