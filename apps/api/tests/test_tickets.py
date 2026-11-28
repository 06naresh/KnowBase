"""Ticket ownership, lifecycle, conversation, assignment, and history tests."""

import uuid
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import AuditLog, Base, Role, Ticket, TicketCategory
from app.repositories import auth as auth_repository

TICKETS = "/api/v1/tickets"
AUTH = "/api/v1/auth"
PASSWORD = "ExamplePassword123!"


@pytest.fixture
def db_engine():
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
def db(db_engine) -> Session:
    with Session(db_engine) as session:
        yield session
        session.rollback()


@pytest.fixture
def client(db: Session) -> TestClient:
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def make_user(db: Session, role_name: str, email: str) -> object:
    """Bootstrap users directly because public registration is CUSTOMER-only."""
    role = db.scalar(select(Role).where(Role.name == role_name))
    assert role is not None
    user = auth_repository.create_user(
        db,
        role_id=role.id,
        email=email,
        password_hash=hash_password(PASSWORD),
        first_name=role_name.title(),
        last_name="Tester",
    )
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


def category_id(db: Session) -> uuid.UUID:
    category = db.scalar(select(TicketCategory).where(TicketCategory.is_active.is_(True)))
    assert category is not None
    return category.id


def create_ticket(
    client: TestClient,
    token: str,
    db: Session,
    *,
    subject: str = "Unable to access my account",
    priority: str = "MEDIUM",
) -> dict:
    response = client.post(
        TICKETS,
        json={
            "subject": subject,
            "description": "The issue started after I reset my password.",
            "category_id": str(category_id(db)),
            "priority": priority,
        },
        headers=bearer(token),
    )
    assert response.status_code == 201, response.text
    return response.json()["data"]


def change_status(
    client: TestClient, token: str, ticket_id: uuid.UUID, status: str
) -> dict:
    response = client.patch(
        f"{TICKETS}/{ticket_id}/status",
        json={"status": status, "reason": "Test workflow transition"},
        headers=bearer(token),
    )
    assert response.status_code == 200, response.text
    return response.json()["data"]


def test_customer_creates_ticket_with_server_owned_identity(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    other = make_user(db, "CUSTOMER", "other@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    token = token_for(client, customer.email)

    rejected = client.post(
        TICKETS,
        json={
            "subject": "Unauthorized ownership attempt",
            "description": "The client should not choose the ticket owner.",
            "category_id": str(category_id(db)),
            "customer_id": str(other.id),
        },
        headers=bearer(token),
    )
    assert rejected.status_code == 422

    ticket = create_ticket(client, token, db)
    assert ticket["status"] == "OPEN"
    assert ticket["priority"] == "MEDIUM"
    assert isinstance(ticket["ticket_number"], int)

    stored = db.get(Ticket, uuid.UUID(ticket["id"]))
    assert stored is not None
    assert stored.customer_id == customer.id
    assert stored.created_at is not None
    assert db.scalar(
        select(AuditLog.action).where(
            AuditLog.entity_type == "TICKET",
            AuditLog.entity_id == stored.id,
            AuditLog.action == "TICKET_CREATED",
        )
    ) == "TICKET_CREATED"

    agent_denied = client.post(
        TICKETS,
        json={
            "subject": "Agent creation attempt",
            "description": "Agents should use their assigned queue instead.",
            "category_id": str(category_id(db)),
        },
        headers=bearer(token_for(client, agent.email)),
    )
    assert agent_denied.status_code == 403
    assert client.post(
        TICKETS,
        json={
            "subject": "Anonymous creation attempt",
            "description": "Anonymous callers must be rejected.",
            "category_id": str(category_id(db)),
        },
    ).status_code == 401


def test_customer_list_and_detail_are_limited_to_own_tickets(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    other = make_user(db, "CUSTOMER", "other@example.com")
    own = create_ticket(
        client,
        token_for(client, customer.email),
        db,
        subject="Unique subject for my ticket",
    )
    foreign = create_ticket(
        client,
        token_for(client, other.email),
        db,
        subject="Unique subject for another customer",
    )
    token = token_for(client, customer.email)

    listing = client.get(TICKETS, headers=bearer(token))
    assert listing.status_code == 200, listing.text
    assert [item["id"] for item in listing.json()["data"]] == [own["id"]]
    assert listing.json()["pagination"]["total_items"] == 1

    filtered = client.get(
        TICKETS, params={"search": "another customer"}, headers=bearer(token)
    )
    assert filtered.status_code == 200
    assert filtered.json()["data"] == []

    assert client.get(f"{TICKETS}/{own['id']}", headers=bearer(token)).status_code == 200
    assert client.get(f"{TICKETS}/{foreign['id']}", headers=bearer(token)).status_code == 404
    assert (
        client.get(f"{TICKETS}/{foreign['id']}/messages", headers=bearer(token)).status_code
        == 404
    )


def test_agent_queue_and_admin_listing_follow_role_access(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent_one = make_user(db, "AGENT", "agent-one@example.com")
    agent_two = make_user(db, "AGENT", "agent-two@example.com")
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer_token = token_for(client, customer.email)
    tickets = [
        create_ticket(client, customer_token, db, subject=f"Queue ticket number {index}")
        for index in range(3)
    ]

    admin_token = token_for(client, admin.email)
    admin_list = client.get(
        TICKETS,
        params={"page": 1, "page_size": 2, "sort_by": "ticket_number", "sort_order": "desc"},
        headers=bearer(admin_token),
    )
    assert admin_list.status_code == 200, admin_list.text
    assert len(admin_list.json()["data"]) == 2
    assert admin_list.json()["pagination"] == {
        "page": 1,
        "page_size": 2,
        "total_items": 3,
        "total_pages": 2,
    }

    agent_one_token = token_for(client, agent_one.email)
    accepted = client.post(
        f"{TICKETS}/{tickets[0]['id']}/assignments/accept",
        headers=bearer(agent_one_token),
    )
    assert accepted.status_code == 201, accepted.text

    agent_two_token = token_for(client, agent_two.email)
    agent_two_list = client.get(TICKETS, headers=bearer(agent_two_token))
    assert agent_two_list.status_code == 200
    assert {item["id"] for item in agent_two_list.json()["data"]} == {
        tickets[1]["id"],
        tickets[2]["id"],
    }
    assert (
        client.get(
            f"{TICKETS}/{tickets[0]['id']}", headers=bearer(agent_two_token)
        ).status_code
        == 404
    )
    assert (
        client.get(
            f"{TICKETS}/{tickets[0]['id']}", headers=bearer(agent_one_token)
        ).status_code
        == 200
    )
    assert (
        client.get(
            f"{TICKETS}/{tickets[0]['id']}", headers=bearer(admin_token)
        ).status_code
        == 200
    )


def test_public_messages_and_internal_notes_are_separate(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    other_agent = make_user(db, "AGENT", "other-agent@example.com")
    customer_token = token_for(client, customer.email)
    agent_token = token_for(client, agent.email)
    ticket = create_ticket(client, customer_token, db)

    accepted = client.post(
        f"{TICKETS}/{ticket['id']}/assignments/accept", headers=bearer(agent_token)
    )
    assert accepted.status_code == 201

    note_text = "SECRET_INTERNAL_NOTE_DO_NOT_LEAK"
    note = client.post(
        f"{TICKETS}/{ticket['id']}/internal-notes",
        json={"note": note_text},
        headers=bearer(agent_token),
    )
    assert note.status_code == 201, note.text

    public_from_agent = client.post(
        f"{TICKETS}/{ticket['id']}/messages",
        json={"message": "We are investigating the issue."},
        headers=bearer(agent_token),
    )
    assert public_from_agent.status_code == 201
    public_from_customer = client.post(
        f"{TICKETS}/{ticket['id']}/messages",
        json={"message": "Thank you, I can provide more details."},
        headers=bearer(customer_token),
    )
    assert public_from_customer.status_code == 201

    customer_detail = client.get(
        f"{TICKETS}/{ticket['id']}", headers=bearer(customer_token)
    )
    assert customer_detail.status_code == 200
    assert "internal_notes" not in customer_detail.json()["data"]
    assert note_text not in customer_detail.text
    assert len(customer_detail.json()["data"]["messages"]) == 2

    customer_messages = client.get(
        f"{TICKETS}/{ticket['id']}/messages", headers=bearer(customer_token)
    )
    assert note_text not in customer_messages.text
    assert (
        client.post(
            f"{TICKETS}/{ticket['id']}/internal-notes",
            json={"note": "Customer should not be able to add this."},
            headers=bearer(customer_token),
        ).status_code
        == 403
    )

    staff_notes = client.get(
        f"{TICKETS}/{ticket['id']}/internal-notes", headers=bearer(agent_token)
    )
    assert staff_notes.status_code == 200
    assert staff_notes.json()["data"][0]["note"] == note_text
    assert (
        client.get(
            f"{TICKETS}/{ticket['id']}/internal-notes",
            headers=bearer(token_for(client, other_agent.email)),
        ).status_code
        == 404
    )


def test_status_transitions_are_validated_and_recorded(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer_token = token_for(client, customer.email)
    admin_token = token_for(client, admin.email)
    ticket = create_ticket(client, customer_token, db, subject="Status workflow ticket")
    ticket_id = uuid.UUID(ticket["id"])

    invalid = client.patch(
        f"{TICKETS}/{ticket['id']}/status",
        json={"status": "CLOSED"},
        headers=bearer(admin_token),
    )
    assert invalid.status_code == 409
    assert invalid.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    customer_denied = client.patch(
        f"{TICKETS}/{ticket['id']}/status",
        json={"status": "IN_PROGRESS"},
        headers=bearer(customer_token),
    )
    assert customer_denied.status_code == 403

    for status in (
        "IN_PROGRESS",
        "WAITING_FOR_CUSTOMER",
        "IN_PROGRESS",
        "RESOLVED",
        "CLOSED",
    ):
        change_status(client, admin_token, ticket["id"], status)

    stored = db.get(Ticket, ticket_id)
    assert stored is not None
    assert stored.status == "CLOSED"
    assert stored.resolved_at is not None
    assert stored.closed_at is not None
    assert isinstance(stored.resolved_at, datetime)

    history = client.get(
        f"{TICKETS}/{ticket['id']}/history", headers=bearer(customer_token)
    )
    assert history.status_code == 200, history.text
    assert len(history.json()["data"]["status_changes"]) == 5
    assert (
        history.json()["data"]["status_changes"][-1]["new_status"] == "CLOSED"
    )


def test_priority_update_is_staff_only_and_audited(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    customer_token = token_for(client, customer.email)
    agent_token = token_for(client, agent.email)
    ticket = create_ticket(client, customer_token, db)
    ticket_id = uuid.UUID(ticket["id"])

    accepted = client.post(
        f"{TICKETS}/{ticket['id']}/assignments/accept", headers=bearer(agent_token)
    )
    assert accepted.status_code == 201

    denied = client.patch(
        f"{TICKETS}/{ticket['id']}/priority",
        json={"priority": "URGENT"},
        headers=bearer(customer_token),
    )
    assert denied.status_code == 403

    updated = client.patch(
        f"{TICKETS}/{ticket['id']}/priority",
        json={"priority": "URGENT"},
        headers=bearer(agent_token),
    )
    assert updated.status_code == 200, updated.text
    assert db.get(Ticket, ticket_id).priority == "URGENT"

    history = client.get(
        f"{TICKETS}/{ticket['id']}/history", headers=bearer(customer_token)
    )
    assert history.status_code == 200
    priority_changes = history.json()["data"]["priority_changes"]
    assert len(priority_changes) == 1
    assert priority_changes[0]["old_value"] == "MEDIUM"
    assert priority_changes[0]["new_value"] == "URGENT"
    assert db.scalar(
        select(AuditLog.action).where(
            AuditLog.entity_type == "TICKET",
            AuditLog.entity_id == ticket_id,
            AuditLog.action == "TICKET_PRIORITY_CHANGED",
        )
    ) == "TICKET_PRIORITY_CHANGED"

    rejected = client.patch(
        f"{TICKETS}/{ticket['id']}",
        json={"priority": "LOW", "status": "CLOSED"},
        headers=bearer(agent_token),
    )
    assert rejected.status_code == 422


def test_assignment_history_is_preserved_and_customer_denied(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent_one = make_user(db, "AGENT", "agent-one@example.com")
    agent_two = make_user(db, "AGENT", "agent-two@example.com")
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer_token = token_for(client, customer.email)
    agent_one_token = token_for(client, agent_one.email)
    agent_two_token = token_for(client, agent_two.email)
    admin_token = token_for(client, admin.email)
    ticket = create_ticket(client, customer_token, db)

    assert (
        client.get(
            f"{TICKETS}/{ticket['id']}/assignments", headers=bearer(customer_token)
        ).status_code
        == 403
    )

    accepted = client.post(
        f"{TICKETS}/{ticket['id']}/assignments/accept", headers=bearer(agent_one_token)
    )
    assert accepted.status_code == 201

    duplicate = client.post(
        f"{TICKETS}/{ticket['id']}/assignments/accept", headers=bearer(agent_one_token)
    )
    assert duplicate.status_code == 409

    invalid_target = client.post(
        f"{TICKETS}/{ticket['id']}/assignments",
        json={"assigned_to": str(customer.id)},
        headers=bearer(admin_token),
    )
    assert invalid_target.status_code == 422

    reassigned = client.post(
        f"{TICKETS}/{ticket['id']}/assignments",
        json={
            "assigned_to": str(agent_two.id),
            "assignment_note": "Escalated to a senior agent",
        },
        headers=bearer(admin_token),
    )
    assert reassigned.status_code == 201, reassigned.text

    agent_one_reply = client.post(
        f"{TICKETS}/{ticket['id']}/messages",
        json={"message": "This reply should no longer be permitted."},
        headers=bearer(agent_one_token),
    )
    assert agent_one_reply.status_code == 404

    agent_two_reply = client.post(
        f"{TICKETS}/{ticket['id']}/messages",
        json={"message": "I have taken over this ticket."},
        headers=bearer(agent_two_token),
    )
    assert agent_two_reply.status_code == 201

    unassigned = client.delete(
        f"{TICKETS}/{ticket['id']}/assignments/current", headers=bearer(admin_token)
    )
    assert unassigned.status_code == 200, unassigned.text

    history = client.get(
        f"{TICKETS}/{ticket['id']}/assignments", headers=bearer(admin_token)
    )
    assert history.status_code == 200
    records = history.json()["data"]
    assert len(records) == 2
    assert all(record["unassigned_at"] is not None for record in records)
    assert records[0]["assigned_to"] == str(agent_two.id)
    assert records[1]["assigned_to"] == str(agent_one.id)
    assert records[0]["assignment_note"] == "Escalated to a senior agent"

    detail = client.get(f"{TICKETS}/{ticket['id']}", headers=bearer(admin_token))
    assert detail.json()["data"]["current_assignment"] is None


def test_reopen_policy_differs_for_customers_and_staff(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer_token = token_for(client, customer.email)
    admin_token = token_for(client, admin.email)
    ticket = create_ticket(client, customer_token, db, subject="Reopen policy ticket")
    ticket_id = ticket["id"]

    change_status(client, admin_token, ticket_id, "IN_PROGRESS")
    change_status(client, admin_token, ticket_id, "RESOLVED")

    customer_reopen = client.post(
        f"{TICKETS}/{ticket_id}/reopen",
        json={"reason": "The issue is still happening"},
        headers=bearer(customer_token),
    )
    assert customer_reopen.status_code == 200, customer_reopen.text
    assert customer_reopen.json()["data"]["status"] == "OPEN"

    change_status(client, admin_token, ticket_id, "IN_PROGRESS")
    change_status(client, admin_token, ticket_id, "RESOLVED")
    change_status(client, admin_token, ticket_id, "CLOSED")

    customer_closed_reopen = client.post(
        f"{TICKETS}/{ticket_id}/reopen",
        json={"reason": "I want to reopen a closed ticket"},
        headers=bearer(customer_token),
    )
    assert customer_closed_reopen.status_code == 403

    staff_reopen = client.post(
        f"{TICKETS}/{ticket_id}/reopen",
        json={"reason": "Valid escalation reopen"},
        headers=bearer(admin_token),
    )
    assert staff_reopen.status_code == 200, staff_reopen.text
    assert staff_reopen.json()["data"]["status"] == "OPEN"
    assert db.get(Ticket, uuid.UUID(ticket_id)).closed_at is None
