"""Administrative summaries, reports, audit logs, and category-management tests."""

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import (
    AuditLog,
    Base,
    Faq,
    KnowledgeArticle,
    Role,
    Ticket,
    TicketAssignment,
    TicketCategory,
    User,
)
from app.repositories import auth as auth_repository

AUTH = "/api/v1/auth"
ADMIN = "/api/v1/admin"
REPORTS = "/api/v1/reports"
AUDIT = "/api/v1/audit-logs"
CATEGORIES = "/api/v1/categories"
PASSWORD = "ExamplePassword123!"

ADMIN_READ_ENDPOINTS = (
    f"{ADMIN}/dashboard",
    f"{ADMIN}/statistics",
    f"{ADMIN}/users/summary",
    f"{ADMIN}/tickets/summary",
    f"{REPORTS}/tickets",
    f"{REPORTS}/agents",
    f"{REPORTS}/categories",
    AUDIT,
)

TICKET_KEYS = {
    "total_tickets",
    "open_tickets",
    "in_progress_tickets",
    "waiting_for_customer_tickets",
    "resolved_tickets",
    "closed_tickets",
    "unassigned_tickets",
    "high_priority_tickets",
}

DASHBOARD_KEYS = TICKET_KEYS | {
    "total_users",
    "active_users",
    "published_articles",
    "published_faqs",
}


@pytest.fixture
def db_engine() -> Any:
    """Create a fresh schema in the dedicated local test database."""
    settings = get_settings()
    assert settings.test_database_url, "TEST_DATABASE_URL must be configured"
    assert settings.test_database_url != settings.database_url
    engine = create_engine(settings.test_database_url)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        seed_lookup_data(session)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def db(db_engine: Any) -> Session:
    with Session(db_engine) as session:
        yield session
        session.rollback()


@pytest.fixture
def client(db: Session) -> TestClient:
    def override_get_db() -> Any:
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def make_user(
    db: Session,
    role_name: str,
    email: str,
    *,
    first_name: str | None = None,
    is_active: bool = True,
    deleted_at: datetime | None = None,
) -> User:
    role = db.scalar(select(Role).where(Role.name == role_name))
    assert role is not None
    user = auth_repository.create_user(
        db,
        role_id=role.id,
        email=email,
        password_hash=hash_password(PASSWORD),
        first_name=first_name or role_name.title(),
        last_name="Tester",
    )
    user.is_active = is_active
    user.deleted_at = deleted_at
    db.commit()
    db.refresh(user)
    return user


def token_for(client: TestClient, email: str) -> str:
    response = client.post(
        f"{AUTH}/login", json={"email": email, "password": PASSWORD}
    )
    assert response.status_code == 200, response.text
    return response.json()["data"]["access_token"]


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def active_category(db: Session, name: str) -> TicketCategory:
    category = db.scalar(
        select(TicketCategory).where(
            TicketCategory.name == name, TicketCategory.is_active.is_(True)
        )
    )
    assert category is not None
    return category


def make_ticket(
    db: Session,
    *,
    customer: User,
    category: TicketCategory,
    status: str,
    priority: str,
    assigned_to: User | None = None,
    assigned_by: User | None = None,
    age_hours: int = 24,
    resolution_hours: int | None = None,
) -> Ticket:
    created_at = datetime.now(UTC) - timedelta(hours=age_hours)
    number = int(db.scalar(select(func.count()).select_from(Ticket)) or 0) + 100001
    ticket = Ticket(
        ticket_number=number,
        customer_id=customer.id,
        category_id=category.id,
        subject=f"Ticket {number}",
        description="Administrative reporting fixture ticket",
        status=status,
        priority=priority,
        created_at=created_at,
        resolved_at=(
            created_at + timedelta(hours=resolution_hours)
            if resolution_hours is not None
            else None
        ),
    )
    db.add(ticket)
    db.flush()
    if assigned_to is not None:
        db.add(
            TicketAssignment(
                ticket_id=ticket.id,
                assigned_to=assigned_to.id,
                assigned_by=(assigned_by or customer).id,
                assigned_at=created_at + timedelta(minutes=5),
                unassigned_at=None,
            )
        )
    db.commit()
    db.refresh(ticket)
    return ticket


def seed_reporting_data(db: Session) -> dict[str, Any]:
    """Create a consistent mix of accounts, tickets, and published content."""
    admin = make_user(db, "ADMIN", "admin@example.com", first_name="Ada")
    agent_one = make_user(db, "AGENT", "agent-one@example.com", first_name="Alice")
    agent_two = make_user(db, "AGENT", "agent-two@example.com", first_name="Bob")
    customer_one = make_user(db, "CUSTOMER", "customer-one@example.com", first_name="Cara")
    customer_two = make_user(db, "CUSTOMER", "customer-two@example.com", first_name="Dan")
    inactive = make_user(
        db, "CUSTOMER", "inactive@example.com", first_name="Eve", is_active=False
    )
    deleted = make_user(
        db,
        "CUSTOMER",
        "deleted@example.com",
        first_name="Fred",
        is_active=False,
        deleted_at=datetime.now(UTC) - timedelta(days=1),
    )
    billing = active_category(db, "Billing")
    technical = active_category(db, "Technical Support")

    make_ticket(db, customer=customer_one, category=billing, status="OPEN", priority="MEDIUM")
    make_ticket(
        db,
        customer=customer_one,
        category=technical,
        status="IN_PROGRESS",
        priority="HIGH",
        assigned_to=agent_one,
        assigned_by=admin,
    )
    make_ticket(
        db,
        customer=customer_two,
        category=billing,
        status="WAITING_FOR_CUSTOMER",
        priority="LOW",
    )
    make_ticket(
        db,
        customer=customer_one,
        category=technical,
        status="RESOLVED",
        priority="URGENT",
        assigned_to=agent_one,
        assigned_by=admin,
        resolution_hours=2,
    )
    make_ticket(
        db,
        customer=customer_two,
        category=billing,
        status="CLOSED",
        priority="MEDIUM",
        assigned_to=agent_two,
        assigned_by=admin,
        resolution_hours=1,
    )
    make_ticket(db, customer=customer_two, category=technical, status="OPEN", priority="HIGH")

    db.add(
        KnowledgeArticle(
            author_id=admin.id,
            title="Published guide",
            slug="published-guide",
            content="Helpful content",
            status="PUBLISHED",
        )
    )
    db.add(
        KnowledgeArticle(
            author_id=admin.id,
            title="Draft guide",
            slug="draft-guide",
            content="Draft content",
            status="DRAFT",
        )
    )
    db.add(Faq(question="Published FAQ?", answer="Yes", is_published=True))
    db.add(Faq(question="Draft FAQ?", answer="No", is_published=False))
    db.commit()
    return {
        "admin": admin,
        "agent_one": agent_one,
        "agent_two": agent_two,
        "customer_one": customer_one,
        "inactive": inactive,
        "deleted": deleted,
    }


def make_audit(
    db: Session,
    *,
    actor: User | None,
    action: str,
    entity_type: str,
    entity_id: uuid.UUID | None = None,
    details: dict[str, Any] | None = None,
    minutes_ago: int = 0,
) -> AuditLog:
    log = AuditLog(
        actor_id=actor.id if actor else None,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
        ip_address="127.0.0.1",
        created_at=datetime.now(UTC) - timedelta(minutes=minutes_ago),
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def test_admin_reporting_endpoints_require_admin(client: TestClient, db: Session) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    random_id = uuid.uuid4()
    protected = (*ADMIN_READ_ENDPOINTS, f"{AUDIT}/{random_id}")

    for user in (customer, agent):
        headers = bearer(token_for(client, user.email))
        for path in protected:
            response = client.get(path, headers=headers)
            assert response.status_code == 403, (path, response.text)
        for method, path, payload in (
            ("post", CATEGORIES, {"name": "Nope"}),
            ("patch", f"{CATEGORIES}/{random_id}", {"name": "Nope"}),
            ("delete", f"{CATEGORIES}/{random_id}", None),
        ):
            kwargs: dict[str, Any] = {"headers": headers}
            if payload is not None:
                kwargs["json"] = payload
            response = getattr(client, method)(path, **kwargs)
            assert response.status_code == 403, (method, path, response.text)

    for path in protected:
        assert client.get(path).status_code == 401, path
    assert client.post(CATEGORIES, json={"name": "Nope"}).status_code == 401


def test_admin_dashboards_and_summaries_return_expected_metrics(
    client: TestClient, db: Session
) -> None:
    data = seed_reporting_data(db)
    headers = bearer(token_for(client, data["admin"].email))

    dashboard = client.get(f"{ADMIN}/dashboard", headers=headers)
    assert dashboard.status_code == 200, dashboard.text
    body = dashboard.json()
    assert set(body) == {"data", "message"}
    assert set(body["data"]) == DASHBOARD_KEYS
    assert body["data"] == {
        "total_tickets": 6,
        "open_tickets": 2,
        "in_progress_tickets": 1,
        "waiting_for_customer_tickets": 1,
        "resolved_tickets": 1,
        "closed_tickets": 1,
        "unassigned_tickets": 3,
        "high_priority_tickets": 2,
        "total_users": 7,
        "active_users": 5,
        "published_articles": 1,
        "published_faqs": 1,
    }

    ticket_summary = client.get(f"{ADMIN}/tickets/summary", headers=headers)
    assert ticket_summary.status_code == 200, ticket_summary.text
    assert set(ticket_summary.json()["data"]) == TICKET_KEYS

    users_summary = client.get(f"{ADMIN}/users/summary", headers=headers)
    assert users_summary.status_code == 200, users_summary.text
    assert users_summary.json()["data"] == {
        "total_users": 7,
        "active_users": 5,
        "inactive_users": 1,
        "deleted_users": 1,
        "users_by_role": {"CUSTOMER": 4, "AGENT": 2, "ADMIN": 1},
    }

    ticket_report = client.get(f"{REPORTS}/tickets", headers=headers)
    assert ticket_report.status_code == 200, ticket_report.text
    assert set(ticket_report.json()["data"]) == DASHBOARD_KEYS
    assert ticket_report.json()["data"]["total_tickets"] == 6


def test_statistics_and_agent_and_category_reports(client: TestClient, db: Session) -> None:
    data = seed_reporting_data(db)
    headers = bearer(token_for(client, data["admin"].email))

    stats = client.get(f"{ADMIN}/statistics", headers=headers)
    assert stats.status_code == 200, stats.text
    statistics = stats.json()["data"]
    assert statistics["tickets_by_status"] == {
        "OPEN": 2,
        "IN_PROGRESS": 1,
        "WAITING_FOR_CUSTOMER": 1,
        "RESOLVED": 1,
        "CLOSED": 1,
    }
    assert statistics["tickets_by_priority"] == {
        "LOW": 1,
        "MEDIUM": 2,
        "HIGH": 2,
        "URGENT": 1,
    }
    assert sum(row["count"] for row in statistics["tickets_by_category"]) == 6
    assert all(
        set(row) == {"category_id", "name", "count"}
        for row in statistics["tickets_by_category"]
    )
    workload = {row["name"]: row["assigned_count"] for row in statistics["agent_workload"]}
    assert workload == {"Alice Tester": 2, "Bob Tester": 1}
    assert all(
        set(row) == {"agent_id", "name", "assigned_count"}
        for row in statistics["agent_workload"]
    )
    assert statistics["average_resolution_hours"] == 1.5

    agents = client.get(f"{REPORTS}/agents", headers=headers)
    assert agents.status_code == 200, agents.text
    agent_rows = agents.json()["data"]["agents"]
    assert {row["name"]: (row["assigned_count"], row["resolved_count"]) for row in agent_rows} == {
        "Alice Tester": (2, 1),
        "Bob Tester": (1, 1),
    }
    assert all(
        set(row) == {"agent_id", "name", "assigned_count", "resolved_count"}
        for row in agent_rows
    )

    categories = client.get(f"{REPORTS}/categories", headers=headers)
    assert categories.status_code == 200, categories.text
    category_rows = categories.json()["data"]["categories"]
    assert sum(row["ticket_count"] for row in category_rows) == 6
    assert all(
        set(row) == {"category_id", "name", "ticket_count"} for row in category_rows
    )


def test_no_resolved_tickets_yields_null_average_resolution(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    make_ticket(
        db,
        customer=customer,
        category=active_category(db, "Billing"),
        status="OPEN",
        priority="LOW",
    )
    response = client.get(
        f"{ADMIN}/statistics", headers=bearer(token_for(client, admin.email))
    )
    assert response.status_code == 200, response.text
    assert response.json()["data"]["average_resolution_hours"] is None


def test_audit_logs_are_admin_only_filtered_paginated_and_read_only(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com", first_name="Ada")
    actor = make_user(db, "CUSTOMER", "actor@example.com", first_name="Actor")
    other = make_user(db, "AGENT", "other@example.com", first_name="Other")
    target = uuid.uuid4()

    newest = make_audit(
        db,
        actor=actor,
        action="USER_UPDATED",
        entity_type="USER",
        entity_id=target,
        details={"actor_email": "actor@example.com", "password_hash": "must-not-leak"},
        minutes_ago=1,
    )
    middle = make_audit(
        db, actor=admin, action="USER_CREATED", entity_type="USER", minutes_ago=5
    )
    oldest = make_audit(
        db, actor=other, action="TICKET_CREATED", entity_type="TICKET", minutes_ago=10
    )
    headers = bearer(token_for(client, admin.email))

    listed = client.get(AUDIT, headers=headers)
    assert listed.status_code == 200, listed.text
    body = listed.json()
    assert set(body) == {"data", "pagination"}
    assert [row["id"] for row in body["data"]] == [
        str(newest.id),
        str(middle.id),
        str(oldest.id),
    ]
    assert body["pagination"] == {
        "page": 1,
        "page_size": 20,
        "total_items": 3,
        "total_pages": 1,
    }
    assert all(
        set(row)
        == {
            "id",
            "actor_id",
            "actor_email",
            "action",
            "entity_type",
            "entity_id",
            "details",
            "ip_address",
            "created_at",
        }
        for row in body["data"]
    )
    assert body["data"][0]["actor_email"] == "actor@example.com"
    assert "password_hash" not in body["data"][0]["details"]

    for params, expected in (
        ({"actor_id": str(actor.id)}, [str(newest.id)]),
        ({"action": "USER_CREATED"}, [str(middle.id)]),
        ({"entity_type": "TICKET"}, [str(oldest.id)]),
        ({"entity_id": str(target)}, [str(newest.id)]),
        (
            {"created_from": (newest.created_at - timedelta(minutes=1)).isoformat()},
            [str(newest.id)],
        ),
        (
            {"created_to": (middle.created_at + timedelta(minutes=1)).isoformat()},
            [str(middle.id), str(oldest.id)],
        ),
    ):
        response = client.get(AUDIT, params=params, headers=headers)
        assert response.status_code == 200, (params, response.text)
        assert [row["id"] for row in response.json()["data"]] == expected

    first_page = client.get(
        AUDIT, params={"page": 1, "page_size": 2}, headers=headers
    ).json()
    second_page = client.get(
        AUDIT, params={"page": 2, "page_size": 2}, headers=headers
    ).json()
    assert [row["id"] for row in first_page["data"]] == [str(newest.id), str(middle.id)]
    assert [row["id"] for row in second_page["data"]] == [str(oldest.id)]
    assert first_page["pagination"]["total_pages"] == 2

    for invalid in ({"page": 0}, {"page_size": 0}, {"page_size": 101}):
        rejected = client.get(AUDIT, params=invalid, headers=headers)
        assert rejected.status_code == 422
        assert rejected.json()["error"]["code"] == "VALIDATION_ERROR"

    detail = client.get(f"{AUDIT}/{newest.id}", headers=headers)
    assert detail.status_code == 200, detail.text
    assert set(detail.json()) == {"data", "message"}
    assert detail.json()["data"]["id"] == str(newest.id)
    missing = client.get(f"{AUDIT}/{uuid.uuid4()}", headers=headers)
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "RESOURCE_NOT_FOUND"

    assert client.post(AUDIT, json={}, headers=headers).status_code == 405
    assert client.patch(f"{AUDIT}/{newest.id}", json={}, headers=headers).status_code == 405
    assert client.delete(f"{AUDIT}/{newest.id}", headers=headers).status_code == 405


def test_last_active_admin_protection_is_unaffected(client: TestClient, db: Session) -> None:
    admin_one = make_user(db, "ADMIN", "admin-one@example.com", first_name="One")
    admin_two = make_user(db, "ADMIN", "admin-two@example.com", first_name="Two")
    one_headers = bearer(token_for(client, admin_one.email))
    two_headers = bearer(token_for(client, admin_two.email))

    assert client.get(f"{ADMIN}/dashboard", headers=one_headers).status_code == 200
    assert client.get(f"{AUDIT}", headers=one_headers).status_code == 200

    deactivated = client.patch(
        f"/api/v1/users/{admin_one.id}/status",
        json={"is_active": False},
        headers=two_headers,
    )
    assert deactivated.status_code == 200, deactivated.text

    attempts = (
        client.patch(
            f"/api/v1/users/{admin_two.id}/status",
            json={"is_active": False},
            headers=two_headers,
        ),
        client.delete(f"{ADMIN}/users/{admin_two.id}", headers=two_headers),
        client.patch(
            f"/api/v1/users/{admin_two.id}/role",
            json={"role": "AGENT"},
            headers=two_headers,
        ),
    )
    for attempt in attempts:
        assert attempt.status_code == 409, attempt.text
        assert attempt.json()["error"]["code"] == "LAST_ACTIVE_ADMIN_REQUIRED"

    assert client.get(f"{ADMIN}/dashboard", headers=two_headers).status_code == 200


def test_category_management_is_admin_only_and_preserves_references(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    admin_headers = bearer(token_for(client, admin.email))

    created = client.post(
        CATEGORIES,
        json={"name": "Priority Billing", "description": "Escalated invoices"},
        headers=admin_headers,
    )
    assert created.status_code == 201, created.text
    category_data = created.json()["data"]
    assert set(category_data) == {
        "id",
        "name",
        "slug",
        "description",
        "is_active",
        "created_at",
        "updated_at",
    }
    assert category_data["slug"] == "priority-billing"
    assert category_data["is_active"] is True
    category_id = uuid.UUID(category_data["id"])

    duplicate = client.post(
        CATEGORIES, json={"name": "Priority Billing"}, headers=admin_headers
    )
    assert duplicate.status_code == 409

    slug_collision = client.post(
        CATEGORIES, json={"name": "Billing!"}, headers=admin_headers
    )
    assert slug_collision.status_code == 409

    detail = client.get(
        f"{CATEGORIES}/{category_id}",
        headers=bearer(token_for(client, customer.email)),
    )
    assert detail.status_code == 200, detail.text
    assert detail.json()["data"]["name"] == "Priority Billing"

    updated = client.patch(
        f"{CATEGORIES}/{category_id}",
        json={"name": "Billing Escalations", "is_active": True},
        headers=admin_headers,
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["data"]["slug"] == "billing-escalations"
    assert client.patch(
        f"{CATEGORIES}/{category_id}", json={}, headers=admin_headers
    ).status_code == 422

    category = db.get(TicketCategory, category_id)
    assert category is not None
    make_ticket(
        db,
        customer=customer,
        category=category,
        status="OPEN",
        priority="MEDIUM",
    )

    deactivated = client.delete(f"{CATEGORIES}/{category_id}", headers=admin_headers)
    assert deactivated.status_code == 200, deactivated.text
    assert deactivated.json()["data"]["is_active"] is False
    db.expire_all()
    ticket = db.scalar(select(Ticket))
    assert ticket is not None
    assert ticket.category_id == category_id
    assert db.get(TicketCategory, category_id) is not None

    listed_ids = {
        row["id"]
        for row in client.get(
            CATEGORIES, headers=bearer(token_for(client, customer.email))
        ).json()["data"]
    }
    assert str(category_id) not in listed_ids
    assert db.scalar(
        select(func.count())
        .select_from(AuditLog)
        .where(
            AuditLog.entity_type == "TICKET_CATEGORY",
            AuditLog.entity_id == category_id,
        )
    ) == 3

    missing = uuid.uuid4()
    assert client.get(f"{CATEGORIES}/{missing}", headers=admin_headers).status_code == 404
    assert (
        client.patch(
            f"{CATEGORIES}/{missing}", json={"name": "Ghost"}, headers=admin_headers
        ).status_code
        == 404
    )
    assert (
        client.delete(f"{CATEGORIES}/{missing}", headers=admin_headers).status_code == 404
    )
