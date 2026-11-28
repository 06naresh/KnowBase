"""Cross-feature tests for server-generated in-app notifications."""

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import Base, Role, TicketCategory, User
from app.repositories import auth as auth_repository

AUTH = "/api/v1/auth"
TICKETS = "/api/v1/tickets"
USERS = "/api/v1/users"
ADMIN_USERS = "/api/v1/admin/users"
NOTIFICATIONS = "/api/v1/notifications"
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


def make_user(db: Session, role_name: str, email: str) -> User:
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


def active_category_id(db: Session) -> uuid.UUID:
    category = db.scalar(select(TicketCategory).where(TicketCategory.is_active.is_(True)))
    assert category is not None
    return category.id


def notification_data(client: TestClient, token: str) -> list[dict]:
    response = client.get(
        NOTIFICATIONS,
        params={"page": 1, "page_size": 100},
        headers=bearer(token),
    )
    assert response.status_code == 200, response.text
    return response.json()["data"]


def notification_types(client: TestClient, token: str) -> set[str]:
    return {item["notification_type"] for item in notification_data(client, token)}


def test_ticket_workflow_generates_authorized_notifications(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    first_agent = make_user(db, "AGENT", "agent-one@example.com")
    second_agent = make_user(db, "AGENT", "agent-two@example.com")
    customer_token = token_for(client, customer.email)
    first_agent_token = token_for(client, first_agent.email)
    second_agent_token = token_for(client, second_agent.email)

    created = client.post(
        TICKETS,
        json={
            "subject": "Printer is jammed",
            "description": "The office printer has a persistent paper jam.",
            "category_id": str(active_category_id(db)),
            "priority": "MEDIUM",
        },
        headers=bearer(customer_token),
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["data"]["id"]

    assert "TICKET_CREATED" in notification_types(client, first_agent_token)
    assert "TICKET_CREATED" in notification_types(client, second_agent_token)
    assert "TICKET_CREATED" not in notification_types(client, customer_token)

    assigned = client.post(
        f"{TICKETS}/{ticket_id}/assignments",
        json={
            "assigned_to": str(second_agent.id),
            "assignment_note": "Please take the lead",
        },
        headers=bearer(first_agent_token),
    )
    assert assigned.status_code == 201, assigned.text
    assert "TICKET_ASSIGNED" in notification_types(client, second_agent_token)
    assert "TICKET_ASSIGNED" not in notification_types(client, first_agent_token)

    reply = client.post(
        f"{TICKETS}/{ticket_id}/messages",
        json={"message": "We are investigating the paper jam."},
        headers=bearer(second_agent_token),
    )
    assert reply.status_code == 201, reply.text
    assert "AGENT_RESPONSE" in notification_types(client, customer_token)

    status = client.patch(
        f"{TICKETS}/{ticket_id}/status",
        json={"status": "IN_PROGRESS", "reason": "Investigating"},
        headers=bearer(second_agent_token),
    )
    assert status.status_code == 200, status.text
    assert "TICKET_STATUS_CHANGED" in notification_types(client, customer_token)

    secret = "INTERNAL_NOTE_SECRET_MUST_NOT_BE_NOTIFIED"
    note = client.post(
        f"{TICKETS}/{ticket_id}/internal-notes",
        json={"note": secret},
        headers=bearer(second_agent_token),
    )
    assert note.status_code == 201, note.text
    customer_notifications = notification_data(client, customer_token)
    assert secret not in str(customer_notifications)
    assert "INTERNAL_NOTE" not in str(customer_notifications)
    assert {
        item["notification_type"] for item in customer_notifications
    } == {"AGENT_RESPONSE", "TICKET_STATUS_CHANGED"}

    customer_reply = client.post(
        f"{TICKETS}/{ticket_id}/messages",
        json={"message": "Thank you for the update."},
        headers=bearer(customer_token),
    )
    assert customer_reply.status_code == 201, customer_reply.text
    assert len(
        [
            item
            for item in notification_data(client, customer_token)
            if item["notification_type"] == "AGENT_RESPONSE"
        ]
    ) == 1


def test_administrative_events_generate_owner_scoped_notifications(
    client: TestClient, db: Session
) -> None:
    administrator = make_user(db, "ADMIN", "admin@example.com")
    admin_token = token_for(client, administrator.email)

    created = client.post(
        ADMIN_USERS,
        json={
            "email": "newcustomer@example.com",
            "password": PASSWORD,
            "first_name": "New",
            "last_name": "Customer",
            "role": "CUSTOMER",
        },
        headers=bearer(admin_token),
    )
    assert created.status_code == 201, created.text
    target_id = created.json()["data"]["id"]
    target_token = token_for(client, "newcustomer@example.com")

    assert "ACCOUNT_CREATED" in notification_types(client, target_token)
    assert "ACCOUNT_CREATED" not in notification_types(client, admin_token)

    role_changed = client.patch(
        f"{USERS}/{target_id}/role",
        json={"role": "AGENT"},
        headers=bearer(admin_token),
    )
    assert role_changed.status_code == 200, role_changed.text
    target_token = token_for(client, "newcustomer@example.com")
    assert "ACCOUNT_ROLE_CHANGED" in notification_types(client, target_token)

    deactivated = client.patch(
        f"{USERS}/{target_id}/status",
        json={"is_active": False, "reason": "Administrative test"},
        headers=bearer(admin_token),
    )
    assert deactivated.status_code == 200, deactivated.text

    reactivated = client.patch(
        f"{USERS}/{target_id}/status",
        json={"is_active": True},
        headers=bearer(admin_token),
    )
    assert reactivated.status_code == 200, reactivated.text
    target_token = token_for(client, "newcustomer@example.com")
    reactivated_types = notification_types(client, target_token)
    assert "ACCOUNT_DEACTIVATED" in reactivated_types
    assert "ACCOUNT_ACTIVATED" in reactivated_types

    soft_deleted = client.delete(
        f"{ADMIN_USERS}/{target_id}",
        params={"reason": "Administrative test"},
        headers=bearer(admin_token),
    )
    assert soft_deleted.status_code == 200, soft_deleted.text

    restored = client.post(
        f"{ADMIN_USERS}/{target_id}/restore", headers=bearer(admin_token)
    )
    assert restored.status_code == 200, restored.text
    target_token = token_for(client, "newcustomer@example.com")
    final_types = notification_types(client, target_token)
    assert "ACCOUNT_SOFT_DELETED" in final_types
    assert "ACCOUNT_RESTORED" in final_types
    assert "ACCOUNT_CREATED" not in notification_types(client, admin_token)


def test_notification_ownership_conceals_foreign_administrative_events(
    client: TestClient, db: Session
) -> None:
    administrator = make_user(db, "ADMIN", "admin@example.com")
    other_user = make_user(db, "CUSTOMER", "other@example.com")
    admin_token = token_for(client, administrator.email)
    other_token = token_for(client, other_user.email)

    created = client.post(
        ADMIN_USERS,
        json={
            "email": "target@example.com",
            "password": PASSWORD,
            "first_name": "Target",
            "last_name": "User",
            "role": "CUSTOMER",
        },
        headers=bearer(admin_token),
    )
    assert created.status_code == 201, created.text
    target_token = token_for(client, "target@example.com")

    target_notifications = notification_data(client, target_token)
    assert target_notifications
    foreign_id = target_notifications[0]["id"]

    denied = client.patch(
        f"{NOTIFICATIONS}/{foreign_id}/read", headers=bearer(other_token)
    )
    assert denied.status_code == 404
    assert denied.json()["error"]["code"] == "RESOURCE_NOT_FOUND"
