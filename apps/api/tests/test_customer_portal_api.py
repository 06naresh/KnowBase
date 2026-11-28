"""Customer portal category lookup and user notification API tests."""

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import Base, Notification, Role, TicketCategory
from app.repositories import auth as auth_repository

AUTH = "/api/v1/auth"
CATEGORIES = "/api/v1/categories"
NOTIFICATIONS = "/api/v1/notifications"
PASSWORD = "ExamplePassword123!"
NOTIFICATION_FIELDS = {
    "id",
    "title",
    "message",
    "notification_type",
    "related_ticket_id",
    "is_read",
    "created_at",
    "read_at",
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


def make_user(db: Session, role_name: str, email: str) -> Any:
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


def make_category(db: Session, name: str, *, is_active: bool) -> TicketCategory:
    category = TicketCategory(name=name, is_active=is_active)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


def make_notification(
    db: Session,
    user: Any,
    title: str,
    *,
    is_read: bool = False,
    minutes_ago: int = 0,
) -> Notification:
    current = datetime.now(UTC)
    notification = Notification(
        user_id=user.id,
        title=title,
        message=f"Message for {title}",
        notification_type="TICKET_UPDATE",
        related_ticket_id=None,
        is_read=is_read,
        created_at=current - timedelta(minutes=minutes_ago),
        read_at=current if is_read else None,
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification


def test_categories_require_authentication_and_exclude_inactive(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    active = make_category(db, "Portal active category", is_active=True)
    inactive = make_category(db, "Portal inactive category", is_active=False)

    response = client.get(
        CATEGORIES, headers=bearer(token_for(client, customer.email))
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == {"data", "message"}
    assert body["message"]
    assert all(set(item) == {"id", "name"} for item in body["data"])

    returned_ids = {item["id"] for item in body["data"]}
    assert str(active.id) in returned_ids
    assert str(inactive.id) not in returned_ids
    for item in body["data"]:
        category = db.get(TicketCategory, uuid.UUID(item["id"]))
        assert category is not None
        assert category.is_active is True

    agent_response = client.get(
        CATEGORIES, headers=bearer(token_for(client, agent.email))
    )
    assert agent_response.status_code == 200
    assert client.get(CATEGORIES).status_code == 401


def test_notification_list_is_owner_scoped_filtered_and_paginated(
    client: TestClient, db: Session
) -> None:
    owner = make_user(db, "CUSTOMER", "owner@example.com")
    other = make_user(db, "CUSTOMER", "other@example.com")
    oldest = make_notification(db, owner, "Oldest unread", minutes_ago=4)
    older = make_notification(db, owner, "Older unread", minutes_ago=3)
    read = make_notification(db, owner, "Read notice", is_read=True, minutes_ago=2)
    newest = make_notification(db, owner, "Newest unread", minutes_ago=1)
    foreign = make_notification(db, other, "Foreign notice", minutes_ago=1)

    headers = bearer(token_for(client, owner.email))
    response = client.get(NOTIFICATIONS, headers=headers)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == {"data", "pagination"}
    assert [item["id"] for item in body["data"]] == [
        str(newest.id),
        str(read.id),
        str(older.id),
        str(oldest.id),
    ]
    assert all(set(item) == NOTIFICATION_FIELDS for item in body["data"])
    assert str(foreign.id) not in {item["id"] for item in body["data"]}
    assert body["pagination"] == {
        "page": 1,
        "page_size": 20,
        "total_items": 4,
        "total_pages": 1,
    }

    read_only = client.get(
        NOTIFICATIONS, params={"is_read": True}, headers=headers
    )
    assert [item["id"] for item in read_only.json()["data"]] == [str(read.id)]

    unread_only = client.get(
        NOTIFICATIONS, params={"is_read": False}, headers=headers
    )
    assert {item["id"] for item in unread_only.json()["data"]} == {
        str(newest.id),
        str(older.id),
        str(oldest.id),
    }

    first_page = client.get(
        NOTIFICATIONS, params={"page": 1, "page_size": 2}, headers=headers
    ).json()
    second_page = client.get(
        NOTIFICATIONS, params={"page": 2, "page_size": 2}, headers=headers
    ).json()
    assert [item["id"] for item in first_page["data"]] == [
        str(newest.id),
        str(read.id),
    ]
    assert [item["id"] for item in second_page["data"]] == [
        str(older.id),
        str(oldest.id),
    ]
    assert first_page["pagination"] == {
        "page": 1,
        "page_size": 2,
        "total_items": 4,
        "total_pages": 2,
    }

    for invalid_params in ({"page": 0}, {"page_size": 101}, {"is_read": "maybe"}):
        rejected = client.get(NOTIFICATIONS, params=invalid_params, headers=headers)
        assert rejected.status_code == 422
        assert rejected.json()["error"]["code"] == "VALIDATION_ERROR"


def test_notification_mutations_are_owner_only_and_conceal_foreign_records(
    client: TestClient, db: Session
) -> None:
    owner = make_user(db, "CUSTOMER", "owner@example.com")
    other = make_user(db, "CUSTOMER", "other@example.com")
    own_unread = make_notification(db, owner, "Own unread")
    own_read = make_notification(db, owner, "Own read", is_read=True, minutes_ago=1)
    own_unread_for_all = make_notification(
        db, owner, "Own unread for read all", minutes_ago=2
    )
    foreign_unread = make_notification(db, other, "Foreign unread")
    foreign_read = make_notification(
        db, other, "Foreign read", is_read=True, minutes_ago=1
    )

    headers = bearer(token_for(client, owner.email))
    marked = client.patch(
        f"{NOTIFICATIONS}/{own_unread.id}/read", headers=headers
    )
    assert marked.status_code == 200, marked.text
    marked_body = marked.json()
    assert set(marked_body) == {"data", "message"}
    assert set(marked_body["data"]) == NOTIFICATION_FIELDS
    assert marked_body["data"]["id"] == str(own_unread.id)
    assert marked_body["data"]["is_read"] is True
    assert marked_body["data"]["read_at"] is not None

    foreign_mark = client.patch(
        f"{NOTIFICATIONS}/{foreign_unread.id}/read", headers=headers
    )
    assert foreign_mark.status_code == 404
    assert foreign_mark.json()["error"]["code"] == "RESOURCE_NOT_FOUND"
    db.refresh(foreign_unread)
    assert foreign_unread.is_read is False
    assert foreign_unread.read_at is None

    missing_id = uuid.uuid4()
    assert (
        client.patch(f"{NOTIFICATIONS}/{missing_id}/read", headers=headers).status_code
        == 404
    )

    mark_all = client.patch(f"{NOTIFICATIONS}/read-all", headers=headers)
    assert mark_all.status_code == 200, mark_all.text
    assert set(mark_all.json()) == {"data", "message"}
    assert mark_all.json()["data"] == {"updated_count": 1}
    db.refresh(own_unread_for_all)
    assert own_unread_for_all.is_read is True
    assert own_unread_for_all.read_at is not None
    assert client.patch(f"{NOTIFICATIONS}/read-all", headers=headers).json()["data"] == {
        "updated_count": 0
    }
    db.refresh(foreign_unread)
    assert foreign_unread.is_read is False

    deleted = client.delete(f"{NOTIFICATIONS}/{own_read.id}", headers=headers)
    assert deleted.status_code == 200, deleted.text
    assert set(deleted.json()) == {"data", "message"}
    assert deleted.json()["data"] == {"id": str(own_read.id), "deleted": True}
    assert db.get(Notification, own_read.id) is None

    foreign_delete = client.delete(
        f"{NOTIFICATIONS}/{foreign_read.id}", headers=headers
    )
    assert foreign_delete.status_code == 404
    assert foreign_delete.json()["error"]["code"] == "RESOURCE_NOT_FOUND"
    assert db.get(Notification, foreign_read.id) is not None
    assert (
        client.delete(f"{NOTIFICATIONS}/{missing_id}", headers=headers).status_code
        == 404
    )

    assert client.get(NOTIFICATIONS).status_code == 401
    assert client.patch(f"{NOTIFICATIONS}/read-all").status_code == 401
    assert (
        client.patch(f"{NOTIFICATIONS}/{own_unread.id}/read").status_code == 401
    )
    assert client.delete(f"{NOTIFICATIONS}/{own_unread.id}").status_code == 401


def test_phase9_customer_portal_routes_are_registered() -> None:
    methods_by_path: dict[str, set[str]] = {}
    for route in app.routes:
        path = getattr(route, "path", None)
        if path is not None:
            methods_by_path.setdefault(path, set()).update(
                getattr(route, "methods", set()) or set()
            )

    expected = {
        ("/api/v1/categories", "GET"),
        ("/api/v1/notifications", "GET"),
        ("/api/v1/notifications/read-all", "PATCH"),
        ("/api/v1/notifications/{notification_id}/read", "PATCH"),
        ("/api/v1/notifications/{notification_id}", "DELETE"),
    }
    for path, method in expected:
        assert method in methods_by_path.get(path, set())
