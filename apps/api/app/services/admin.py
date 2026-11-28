"""Aggregate administrative metrics derived from existing operational tables."""

from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Faq,
    KnowledgeArticle,
    Role,
    Ticket,
    TicketAssignment,
    TicketCategory,
    User,
)
from app.models.enums import TicketPriority, TicketStatus

APPROVED_ROLE_NAMES = ("CUSTOMER", "AGENT", "ADMIN")


def _count(db: Session, model: type, *conditions: Any) -> int:
    return int(
        db.scalar(select(func.count()).select_from(model).where(*conditions)) or 0
    )


def _active_assignment_subquery() -> Any:
    return (
        select(TicketAssignment.ticket_id)
        .where(TicketAssignment.unassigned_at.is_(None))
        .subquery("admin_active_assignment")
    )


def ticket_metrics(db: Session) -> dict[str, int]:
    """Return approved-status, priority, and assignment ticket counts."""
    totals = {
        "total_tickets": _count(db, Ticket),
        "open_tickets": _count(db, Ticket, Ticket.status == TicketStatus.OPEN.value),
        "in_progress_tickets": _count(
            db, Ticket, Ticket.status == TicketStatus.IN_PROGRESS.value
        ),
        "waiting_for_customer_tickets": _count(
            db, Ticket, Ticket.status == TicketStatus.WAITING_FOR_CUSTOMER.value
        ),
        "resolved_tickets": _count(
            db, Ticket, Ticket.status == TicketStatus.RESOLVED.value
        ),
        "closed_tickets": _count(db, Ticket, Ticket.status == TicketStatus.CLOSED.value),
        "high_priority_tickets": _count(
            db, Ticket, Ticket.priority == TicketPriority.HIGH.value
        ),
    }
    active_assignment = _active_assignment_subquery()
    totals["unassigned_tickets"] = int(
        db.scalar(
            select(func.count())
            .select_from(Ticket)
            .outerjoin(
                active_assignment, active_assignment.c.ticket_id == Ticket.id
            )
            .where(active_assignment.c.ticket_id.is_(None))
        )
        or 0
    )
    return totals


def user_metrics(db: Session) -> dict[str, int]:
    """Return account lifecycle and per-role counts."""
    live = (User.is_active.is_(True), User.deleted_at.is_(None))
    inactive = (User.is_active.is_(False), User.deleted_at.is_(None))
    totals = {
        "total_users": _count(db, User),
        "active_users": _count(db, User, *live),
        "inactive_users": _count(db, User, *inactive),
        "deleted_users": _count(db, User, User.deleted_at.is_not(None)),
    }
    by_role = {role: 0 for role in APPROVED_ROLE_NAMES}
    rows = db.execute(
        select(Role.name, func.count(User.id))
        .join(User, User.role_id == Role.id)
        .group_by(Role.name)
    ).all()
    for role_name, count in rows:
        if role_name in by_role:
            by_role[role_name] = int(count)
    totals["users_by_role"] = by_role  # type: ignore[assignment]
    return totals


def published_content_counts(db: Session) -> dict[str, int]:
    """Return public-facing article and FAQ counts."""
    return {
        "published_articles": _count(
            db, KnowledgeArticle, KnowledgeArticle.status == "PUBLISHED"
        ),
        "published_faqs": _count(db, Faq, Faq.is_published.is_(True)),
    }


def build_dashboard_data(db: Session) -> dict[str, Any]:
    """Combine ticket, account, and content metrics for the admin dashboard."""
    users = user_metrics(db)
    return {
        **ticket_metrics(db),
        "total_users": users["total_users"],
        "active_users": users["active_users"],
        **published_content_counts(db),
    }


def build_user_summary_data(db: Session) -> dict[str, Any]:
    """Return account lifecycle counts for the admin user summary."""
    return user_metrics(db)


def build_ticket_summary_data(db: Session) -> dict[str, int]:
    """Return ticket-only counts for the admin ticket summary."""
    return ticket_metrics(db)


def _status_and_priority_breakdowns(
    db: Session,
) -> tuple[dict[str, int], dict[str, int]]:
    by_status = {status.value: 0 for status in TicketStatus}
    by_priority = {priority.value: 0 for priority in TicketPriority}
    for value, count in db.execute(
        select(Ticket.status, func.count()).group_by(Ticket.status)
    ).all():
        if value in by_status:
            by_status[value] = int(count)
    for value, count in db.execute(
        select(Ticket.priority, func.count()).group_by(Ticket.priority)
    ).all():
        if value in by_priority:
            by_priority[value] = int(count)
    return by_status, by_priority


def _ticket_category_counts(db: Session, count_label: str) -> list[dict[str, Any]]:
    count = func.count(Ticket.id).label(count_label)
    rows = db.execute(
        select(TicketCategory.id, TicketCategory.name, count)
        .outerjoin(Ticket, Ticket.category_id == TicketCategory.id)
        .group_by(TicketCategory.id, TicketCategory.name)
        .order_by(TicketCategory.name, TicketCategory.id)
    ).all()
    return [
        {"category_id": row[0], "name": row[1], count_label: int(row[2])}
        for row in rows
    ]


def _user_name(user: User) -> str:
    return " ".join(
        part for part in (user.first_name, user.last_name) if part
    ).strip() or user.email


def _agent_rows(db: Session) -> list[dict[str, Any]]:
    """Return active-agent workload with currently active assignments."""
    active_counts = (
        select(
            TicketAssignment.assigned_to.label("agent_id"),
            func.count().label("assigned_count"),
        )
        .where(
            TicketAssignment.assigned_to.is_not(None),
            TicketAssignment.unassigned_at.is_(None),
        )
        .group_by(TicketAssignment.assigned_to)
        .subquery("agent_active_counts")
    )
    resolved_counts = (
        select(
            TicketAssignment.assigned_to.label("agent_id"),
            func.count().label("resolved_count"),
        )
        .join(Ticket, Ticket.id == TicketAssignment.ticket_id)
        .where(
            TicketAssignment.assigned_to.is_not(None),
            TicketAssignment.unassigned_at.is_(None),
            Ticket.status.in_((TicketStatus.RESOLVED.value, TicketStatus.CLOSED.value)),
        )
        .group_by(TicketAssignment.assigned_to)
        .subquery("agent_resolved_counts")
    )
    rows = db.execute(
        select(
            User,
            func.coalesce(active_counts.c.assigned_count, 0),
            func.coalesce(resolved_counts.c.resolved_count, 0),
        )
        .join(Role, Role.id == User.role_id)
        .outerjoin(active_counts, active_counts.c.agent_id == User.id)
        .outerjoin(resolved_counts, resolved_counts.c.agent_id == User.id)
        .where(
            Role.name == "AGENT",
            User.deleted_at.is_(None),
        )
        .order_by(
            func.coalesce(active_counts.c.assigned_count, 0).desc(),
            User.first_name,
            User.email,
            User.id,
        )
    ).all()
    return [
        {
            "agent_id": user.id,
            "name": _user_name(user),
            "assigned_count": int(assigned),
            "resolved_count": int(resolved),
        }
        for user, assigned, resolved in rows
    ]


def _average_resolution_hours(db: Session) -> float | None:
    value = db.scalar(
        select(
            func.avg(
                func.extract("epoch", Ticket.resolved_at - Ticket.created_at) / 3600.0
            )
        ).where(Ticket.resolved_at.is_not(None))
    )
    return round(float(value), 2) if value is not None else None


def build_statistics_data(db: Session) -> dict[str, Any]:
    """Return detailed status, priority, category, agent, and resolution data."""
    by_status, by_priority = _status_and_priority_breakdowns(db)
    return {
        "tickets_by_status": by_status,
        "tickets_by_priority": by_priority,
        "tickets_by_category": [
            {"category_id": row["category_id"], "name": row["name"], "count": row["count"]}
            for row in _ticket_category_counts(db, "count")
        ],
        "agent_workload": [
            {
                "agent_id": row["agent_id"],
                "name": row["name"],
                "assigned_count": row["assigned_count"],
            }
            for row in _agent_rows(db)
        ],
        "average_resolution_hours": _average_resolution_hours(db),
    }


def build_agent_report_data(db: Session) -> list[dict[str, Any]]:
    """Return assignment and resolution counts for each active agent."""
    return _agent_rows(db)


def build_category_report_data(db: Session) -> list[dict[str, Any]]:
    """Return ticket counts for every ticket category."""
    return _ticket_category_counts(db, "ticket_count")
