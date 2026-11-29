"""RBAC, user-management, lifecycle, and authorization tests."""

import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from threading import Barrier

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.constants import PERMISSION_NAMES
from app.core.errors import ApiError, ErrorCode
from app.core.security import hash_password, verify_password
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import (
    AuditLog,
    Base,
    Role,
    Ticket,
    TicketAssignment,
    TicketInternalNote,
    TicketMessage,
    User,
)
from app.repositories import auth as auth_repository
from app.repositories import users as user_repository
from app.schemas.user import RoleUpdateRequest
from app.services import users as user_service

USERS_PREFIX = "/api/v1/users"
ADMIN_USERS_PREFIX = "/api/v1/admin/users"
AUTH_PREFIX = "/api/v1/auth"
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


def make_user(
    db: Session, role_name: str, email: str, password: str = PASSWORD
) -> User:
    """Bootstrap a user directly because public registration is CUSTOMER-only."""
    role = db.scalar(select(Role).where(Role.name == role_name))
    assert role is not None
    user = auth_repository.create_user(
        db,
        role_id=role.id,
        email=email,
        password_hash=hash_password(password),
        first_name="Test",
        last_name="User",
    )
    db.commit()
    db.refresh(user)
    return user


def token_for(client: TestClient, email: str, password: str = PASSWORD) -> str:
    response = client.post(
        f"{AUTH_PREFIX}/login", json={"email": email, "password": password}
    )
    assert response.status_code == 200, response.text
    return response.json()["data"]["access_token"]


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def audit_actions(db: Session) -> set[str]:
    return set(db.scalars(select(AuditLog.action)).all())


def test_admin_can_create_all_approved_roles(client: TestClient, db: Session) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    headers = bearer(token_for(client, admin.email))
    payloads = [
        ("customer@example.com", "CUSTOMER"),
        ("agent@example.com", "AGENT"),
        ("second-admin@example.com", "ADMIN"),
    ]

    for email, role in payloads:
        response = client.post(
            ADMIN_USERS_PREFIX,
            json={
                "first_name": "Taylor",
                "last_name": "Morgan",
                "email": email,
                "password": PASSWORD,
                "role": role,
            },
            headers=headers,
        )
        assert response.status_code == 201, response.text
        data = response.json()["data"]
        assert data["role"] == role
        assert "password" not in data
        assert "password_hash" not in data
        created = auth_repository.get_user_by_email(db, email)
        assert created is not None
        assert verify_password(created.password_hash, PASSWORD)

    actions = audit_actions(db)
    assert {"USER_CREATED", "ADMIN_CREATED"}.issubset(actions)


def test_non_admins_cannot_create_accounts(client: TestClient, db: Session) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    payload = {
        "first_name": "Mallory",
        "email": "new-admin@example.com",
        "password": PASSWORD,
        "role": "ADMIN",
    }

    for user in (customer, agent):
        response = client.post(
            ADMIN_USERS_PREFIX,
            json=payload,
            headers=bearer(token_for(client, user.email)),
        )
        assert response.status_code == 403, response.text

    anonymous = client.post(ADMIN_USERS_PREFIX, json=payload)
    assert anonymous.status_code == 401


def test_user_directory_is_admin_only_with_filtering(client: TestClient, db: Session) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    make_user(db, "AGENT", "agent-one@example.com")
    make_user(db, "AGENT", "agent-two@example.com")
    make_user(db, "AGENT", "agent-three@example.com")
    make_user(db, "CUSTOMER", "customer@example.com")

    response = client.get(
        USERS_PREFIX,
        params={"page": 1, "page_size": 2, "role": "AGENT"},
        headers=bearer(token_for(client, admin.email)),
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert len(body["data"]) == 2
    assert all(item["role"] == "AGENT" for item in body["data"])
    assert body["pagination"] == {
        "page": 1,
        "page_size": 2,
        "total_items": 3,
        "total_pages": 2,
    }

    search = client.get(
        USERS_PREFIX,
        params={"search": "agent-two@example.com", "is_active": "true"},
        headers=bearer(token_for(client, admin.email)),
    )
    assert search.status_code == 200
    assert [item["email"] for item in search.json()["data"]] == [
        "agent-two@example.com"
    ]

    forbidden = client.get(
        USERS_PREFIX, headers=bearer(token_for(client, "customer@example.com"))
    )
    assert forbidden.status_code == 403


def test_self_profile_update_rejects_privileged_fields(
    client: TestClient, db: Session
) -> None:
    user = make_user(db, "CUSTOMER", "customer@example.com")
    headers = bearer(token_for(client, user.email))

    profile = client.get(f"{USERS_PREFIX}/me", headers=headers)
    assert profile.status_code == 200
    assert profile.json()["data"]["role"] == "CUSTOMER"
    assert "password_hash" not in profile.json()["data"]

    updated = client.patch(
        f"{USERS_PREFIX}/me",
        json={
            "first_name": "Updated",
            "phone": "555-0100",
            "avatar_url": "https://example.com/avatar.png",
            "timezone": "UTC",
        },
        headers=headers,
    )
    assert updated.status_code == 200, updated.text
    db.refresh(user)
    assert user.first_name == "Updated"
    assert user.profile is not None
    assert user.profile.phone == "555-0100"
    assert user.profile.timezone == "UTC"

    rejected = client.patch(
        f"{USERS_PREFIX}/me",
        json={"role": "ADMIN", "is_active": False},
        headers=headers,
    )
    assert rejected.status_code == 422


def test_profile_detail_is_limited_to_self_or_admin(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    other = make_user(db, "CUSTOMER", "other@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")

    assert client.get(
        f"{USERS_PREFIX}/{other.id}", headers=bearer(token_for(client, customer.email))
    ).status_code == 404
    assert client.get(
        f"{USERS_PREFIX}/{other.id}", headers=bearer(token_for(client, agent.email))
    ).status_code == 404
    assert client.get(
        f"{USERS_PREFIX}/{other.id}", headers=bearer(token_for(client, admin.email))
    ).status_code == 200
    assert client.get(
        f"{USERS_PREFIX}/{customer.id}", headers=bearer(token_for(client, customer.email))
    ).status_code == 200


def test_admin_update_records_audit_and_customer_is_denied(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")

    response = client.patch(
        f"{USERS_PREFIX}/{customer.id}",
        json={
            "first_name": "Changed",
            "email": "changed@example.com",
            "is_verified": True,
        },
        headers=bearer(token_for(client, admin.email)),
    )
    assert response.status_code == 200, response.text
    db.refresh(customer)
    assert customer.first_name == "Changed"
    assert customer.email == "changed@example.com"
    assert customer.is_verified is True
    assert "USER_UPDATED" in audit_actions(db)

    denied = client.patch(
        f"{USERS_PREFIX}/{admin.id}",
        json={"first_name": "Nope"},
        headers=bearer(token_for(client, "changed@example.com")),
    )
    assert denied.status_code == 403


def test_deactivation_revokes_sessions_and_protects_last_admin(
    client: TestClient, db: Session
) -> None:
    admin_one = make_user(db, "ADMIN", "admin-one@example.com")
    admin_two = make_user(db, "ADMIN", "admin-two@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    admin_one_token = token_for(client, admin_one.email)
    customer_token = token_for(client, customer.email)

    deactivated = client.patch(
        f"{USERS_PREFIX}/{customer.id}/status",
        json={"is_active": False, "reason": "Suspicious activity"},
        headers=bearer(admin_one_token),
    )
    assert deactivated.status_code == 200, deactivated.text
    assert client.get(f"{AUTH_PREFIX}/me", headers=bearer(customer_token)).status_code == 401
    assert client.post(
        f"{AUTH_PREFIX}/login",
        json={"email": customer.email, "password": PASSWORD},
    ).status_code == 401
    assert {"USER_DEACTIVATED", "USER_SESSIONS_REVOKED"}.issubset(audit_actions(db))

    reactivated = client.patch(
        f"{USERS_PREFIX}/{customer.id}/status",
        json={"is_active": True},
        headers=bearer(admin_one_token),
    )
    assert reactivated.status_code == 200
    assert token_for(client, customer.email)
    assert {"USER_DEACTIVATED", "USER_ACTIVATED", "USER_SESSIONS_REVOKED"}.issubset(
        audit_actions(db)
    )

    deactivate_admin = client.patch(
        f"{USERS_PREFIX}/{admin_one.id}/status",
        json={"is_active": False},
        headers=bearer(token_for(client, admin_two.email)),
    )
    assert deactivate_admin.status_code == 200, deactivate_admin.text

    last_admin = client.patch(
        f"{USERS_PREFIX}/{admin_two.id}/status",
        json={"is_active": False},
        headers=bearer(token_for(client, admin_two.email)),
    )
    assert last_admin.status_code == 409
    assert last_admin.json()["error"]["code"] == ErrorCode.LAST_ACTIVE_ADMIN_REQUIRED


def test_role_change_updates_live_permissions_and_protects_last_admin(
    client: TestClient, db: Session
) -> None:
    admin_one = make_user(db, "ADMIN", "admin-one@example.com")
    admin_two = make_user(db, "ADMIN", "admin-two@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    old_token = token_for(client, customer.email)

    promoted = client.patch(
        f"{USERS_PREFIX}/{customer.id}/role",
        json={"role": "AGENT"},
        headers=bearer(token_for(client, admin_one.email)),
    )
    assert promoted.status_code == 200, promoted.text
    assert promoted.json()["data"]["role"] == "AGENT"
    assert client.get(f"{AUTH_PREFIX}/me", headers=bearer(old_token)).status_code == 401
    assert {"USER_ROLE_CHANGED", "USER_SESSIONS_REVOKED"}.issubset(audit_actions(db))

    db.refresh(customer)
    permissions = user_repository.get_permission_names_for_role(db, customer.role_id)
    assert "ticket.view_assigned" in permissions
    assert "user.manage" not in permissions

    agent_token = token_for(client, customer.email)
    assert client.get(USERS_PREFIX, headers=bearer(agent_token)).status_code == 403

    demote_admin = client.patch(
        f"{USERS_PREFIX}/{admin_one.id}/role",
        json={"role": "CUSTOMER"},
        headers=bearer(token_for(client, admin_two.email)),
    )
    assert demote_admin.status_code == 200, demote_admin.text

    last_admin = client.patch(
        f"{USERS_PREFIX}/{admin_two.id}/role",
        json={"role": "AGENT"},
        headers=bearer(token_for(client, admin_two.email)),
    )
    assert last_admin.status_code == 409
    assert last_admin.json()["error"]["code"] == ErrorCode.LAST_ACTIVE_ADMIN_REQUIRED


def test_soft_delete_and_restore_preserve_account_history(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    token = token_for(client, customer.email)
    admin_headers = bearer(token_for(client, admin.email))

    deleted = client.delete(
        f"{ADMIN_USERS_PREFIX}/{customer.id}",
        params={"reason": "Account closure requested"},
        headers=admin_headers,
    )
    assert deleted.status_code == 200, deleted.text
    assert deleted.json()["data"]["deleted_at"] is not None
    assert client.get(f"{AUTH_PREFIX}/me", headers=bearer(token)).status_code == 401
    assert client.post(
        f"{AUTH_PREFIX}/login",
        json={"email": customer.email, "password": PASSWORD},
    ).status_code == 401
    assert {"USER_SOFT_DELETED", "USER_SESSIONS_REVOKED"}.issubset(audit_actions(db))

    restored = client.post(
        f"{ADMIN_USERS_PREFIX}/{customer.id}/restore", headers=admin_headers
    )
    assert restored.status_code == 200, restored.text
    assert restored.json()["data"]["is_active"] is True
    assert token_for(client, customer.email)
    assert "USER_RESTORED" in audit_actions(db)

    last_admin = client.delete(
        f"{ADMIN_USERS_PREFIX}/{admin.id}", headers=admin_headers
    )
    assert last_admin.status_code == 409


@pytest.mark.parametrize("role_name", ["CUSTOMER", "AGENT"])
def test_non_admin_users_cannot_access_account_management_operations(
    client: TestClient, db: Session, role_name: str
) -> None:
    actor = make_user(db, role_name, f"{role_name.lower()}@example.com")
    target = make_user(db, "CUSTOMER", "target@example.com")
    admin = make_user(db, "ADMIN", "admin@example.com")
    headers = bearer(token_for(client, actor.email))

    denied = [
        (client.get(USERS_PREFIX, headers=headers), 403),
        # Profile detail hides other users with 404 to prevent enumeration.
        (client.get(f"{USERS_PREFIX}/{target.id}", headers=headers), 404),
        (
            client.patch(
                f"{USERS_PREFIX}/{target.id}",
                json={"first_name": "Unauthorized"},
                headers=headers,
            ),
            403,
        ),
        (
            client.patch(
                f"{USERS_PREFIX}/{target.id}/role",
                json={"role": "AGENT"},
                headers=headers,
            ),
            403,
        ),
        (
            client.patch(
                f"{USERS_PREFIX}/{target.id}/status",
                json={"is_active": False},
                headers=headers,
            ),
            403,
        ),
        (client.delete(f"{ADMIN_USERS_PREFIX}/{target.id}", headers=headers), 403),
        (
            client.post(f"{ADMIN_USERS_PREFIX}/{target.id}/restore", headers=headers),
            403,
        ),
    ]

    assert all(response.status_code == expected for response, expected in denied)
    assert (
        client.get(
            USERS_PREFIX, headers=bearer(token_for(client, admin.email))
        ).status_code
        == 200
    )
    db.refresh(target)
    assert target.is_active is True
    assert target.deleted_at is None


def test_soft_delete_retains_ticket_history(client: TestClient, db: Session) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")

    ticket = Ticket(
        customer_id=customer.id,
        subject="History must survive deletion",
        description="Retention policy check",
    )
    db.add(ticket)
    db.flush()
    db.add(
        TicketMessage(
            ticket_id=ticket.id, sender_id=customer.id, message="Public message"
        )
    )
    db.add(
        TicketInternalNote(
            ticket_id=ticket.id, author_id=agent.id, note="SECRET_INTERNAL_NOTE"
        )
    )
    db.add(
        TicketAssignment(
            ticket_id=ticket.id,
            assigned_to=agent.id,
            assigned_by=admin.id,
            assigned_at=datetime.now(UTC),
        )
    )
    db.commit()

    deleted = client.delete(
        f"{ADMIN_USERS_PREFIX}/{customer.id}",
        headers=bearer(token_for(client, admin.email)),
    )
    assert deleted.status_code == 200, deleted.text

    db.refresh(customer)
    assert customer.deleted_at is not None
    assert (
        db.scalar(select(Ticket).where(Ticket.id == ticket.id)) is not None
    )
    assert (
        db.scalar(select(TicketMessage).where(TicketMessage.ticket_id == ticket.id))
        is not None
    )
    assert (
        db.scalar(
            select(TicketInternalNote).where(TicketInternalNote.ticket_id == ticket.id)
        )
        is not None
    )
    assert (
        db.scalar(
            select(TicketAssignment).where(TicketAssignment.ticket_id == ticket.id)
        )
        is not None
    )


def test_role_permission_lookup_covers_all_approved_roles(db: Session) -> None:
    expected = {
        "CUSTOMER": {"ticket.create", "ticket.view_own", "ticket.reply"},
        "AGENT": {
            "ticket.view_assigned",
            "ticket.reply",
            "ticket.internal_note",
            "ticket.assign",
            "ticket.update_status",
        },
        "ADMIN": set(PERMISSION_NAMES),
    }
    for role_name, permissions in expected.items():
        role = db.scalar(select(Role).where(Role.name == role_name))
        assert role is not None
        assert user_repository.get_permission_names_for_role(db, role.id) == permissions


def test_concurrent_admin_demotions_cannot_remove_last_admin(db_engine) -> None:
    with Session(db_engine) as setup:
        admin_one_id = make_user(setup, "ADMIN", "admin-one@example.com").id
        admin_two_id = make_user(setup, "ADMIN", "admin-two@example.com").id

    barrier = Barrier(2)

    def demote(actor_id: uuid.UUID, target_id: uuid.UUID) -> str:
        with Session(db_engine) as session:
            barrier.wait()
            try:
                user_service.change_role(
                    session,
                    actor_id,
                    target_id,
                    RoleUpdateRequest(role="CUSTOMER"),
                )
                return "success"
            except ApiError as exc:
                return exc.code

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(
            executor.map(
                demote,
                [admin_one_id, admin_two_id],
                [admin_two_id, admin_one_id],
            )
        )

    assert results.count("success") == 1
    assert results.count(ErrorCode.LAST_ACTIVE_ADMIN_REQUIRED) == 1

    with Session(db_engine) as verify:
        admin_role = verify.scalar(select(Role).where(Role.name == "ADMIN"))
        assert admin_role is not None
        assert user_repository.count_active_admins(verify, admin_role.id) == 1
