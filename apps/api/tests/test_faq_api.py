"""FAQ API, publication visibility, sanitization, and authorization tests."""

import uuid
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
from app.models import AuditLog, Base, FaqCategory, Role
from app.repositories import auth as auth_repository

AUTH = "/api/v1/auth"
FAQS = "/api/v1/faqs"
PASSWORD = "ExamplePassword123!"


@pytest.fixture
def db_engine() -> Any:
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


def category_id(db: Session, slug: str = "general") -> uuid.UUID:
    category = db.scalar(select(FaqCategory).where(FaqCategory.slug == slug))
    assert category is not None
    return category.id


def create_faq(
    client: TestClient,
    token: str,
    *,
    question: str,
    answer: str = "<p>Answer body</p>",
    category: uuid.UUID | None = None,
    display_order: int = 0,
    is_published: bool = False,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "question": question,
        "answer": answer,
        "display_order": display_order,
        "is_published": is_published,
    }
    if category is not None:
        payload["category_id"] = str(category)
    response = client.post(FAQS, json=payload, headers=bearer(token))
    assert response.status_code == 201, response.text
    return response.json()["data"]


def audit_count(db: Session, action: str) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(AuditLog)
            .where(AuditLog.action == action)
        )
        or 0
    )


def test_public_faq_visibility_search_ordering_and_publication(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    token = token_for(client, admin.email)
    general = category_id(db)

    second = create_faq(
        client,
        token,
        question="Second question",
        category=general,
        display_order=2,
        is_published=True,
    )
    first = create_faq(
        client,
        token,
        question="First question",
        category=general,
        display_order=1,
        is_published=True,
    )
    draft = create_faq(client, token, question="Draft question", category=general)

    listing = client.get(FAQS)
    assert listing.status_code == 200
    assert [item["id"] for item in listing.json()["data"]] == [
        first["id"],
        second["id"],
    ]
    assert listing.json()["pagination"]["total_items"] == 2

    search = client.get(FAQS, params={"search": "Second"})
    assert [item["id"] for item in search.json()["data"]] == [second["id"]]

    by_category = client.get(FAQS, params={"category_id": str(general)})
    assert len(by_category.json()["data"]) == 2

    paged = client.get(FAQS, params={"page": 1, "page_size": 1})
    assert paged.json()["pagination"]["total_pages"] == 2
    assert len(paged.json()["data"]) == 1

    detail = client.get(f"{FAQS}/{first['id']}")
    assert detail.status_code == 200, detail.text
    assert detail.json()["data"]["category"]["slug"] == "general"
    assert client.get(f"{FAQS}/{draft['id']}").status_code == 404

    published = client.patch(
        f"{FAQS}/{draft['id']}",
        json={"is_published": True},
        headers=bearer(token),
    )
    assert published.status_code == 200, published.text
    assert client.get(f"{FAQS}/{draft['id']}").status_code == 200

    unpublished = client.patch(
        f"{FAQS}/{draft['id']}",
        json={"is_published": False},
        headers=bearer(token),
    )
    assert unpublished.status_code == 200, unpublished.text
    assert client.get(f"{FAQS}/{draft['id']}").status_code == 404
    assert audit_count(db, "FAQ_PUBLISHED") >= 1
    assert audit_count(db, "FAQ_UNPUBLISHED") == 1


def test_faq_sanitization_validation_and_category_management(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    token = token_for(client, admin.email)

    faq = create_faq(
        client,
        token,
        question="<b>How does it work?</b>",
        answer=(
            "<p>Read the guide.</p><script>alert(1)</script>"
            '<a href="javascript:alert(1)" onclick="bad()">bad link</a>'
        ),
        is_published=True,
    )
    assert faq["question"] == "How does it work?"
    detail = client.get(f"{FAQS}/{faq['id']}")
    answer = detail.json()["data"]["answer"]
    assert "<script" not in answer
    assert "alert(1)" not in answer
    assert "onclick" not in answer
    assert "javascript:" not in answer

    invalid = client.post(
        FAQS,
        json={"question": "Invalid", "answer": "<p>Body</p>", "display_order": -1},
        headers=bearer(token),
    )
    assert invalid.status_code == 422

    extra_field = client.post(
        FAQS,
        json={"question": "Invalid", "answer": "<p>Body</p>", "author_id": str(admin.id)},
        headers=bearer(token),
    )
    assert extra_field.status_code == 422

    created = client.post(
        f"{FAQS}/categories",
        json={"name": "New FAQ Category", "description": "<b>Description</b>"},
        headers=bearer(token),
    )
    assert created.status_code == 201, created.text
    category = created.json()["data"]
    assert category["slug"] == "new-faq-category"
    assert category["description"] == "Description"

    updated = client.patch(
        f"{FAQS}/categories/{category['id']}",
        json={"name": "Renamed FAQ Category"},
        headers=bearer(token),
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["data"]["slug"] == "new-faq-category"

    deactivated = client.delete(
        f"{FAQS}/categories/{category['id']}", headers=bearer(token)
    )
    assert deactivated.status_code == 200
    public_categories = client.get(f"{FAQS}/categories")
    assert "new-faq-category" not in {
        item["slug"] for item in public_categories.json()["data"]
    }

    invalid_category = client.post(
        FAQS,
        json={
            "question": "Uses inactive category",
            "answer": "<p>Body</p>",
            "category_id": category["id"],
        },
        headers=bearer(token),
    )
    assert invalid_category.status_code == 422

    assert audit_count(db, "FAQ_CATEGORY_CREATED") == 1
    assert audit_count(db, "FAQ_CATEGORY_UPDATED") == 1
    assert audit_count(db, "FAQ_CATEGORY_DEACTIVATED") == 1


def test_faq_management_requires_permission_and_delete(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    admin_token = token_for(client, admin.email)
    customer_token = token_for(client, customer.email)
    agent_token = token_for(client, agent.email)
    faq = create_faq(
        client,
        admin_token,
        question="Protected question",
        is_published=True,
    )

    assert (
        client.post(
            FAQS,
            json={"question": "Forbidden", "answer": "<p>Body</p>"},
            headers=bearer(customer_token),
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"{FAQS}/{faq['id']}",
            json={"question": "Forbidden"},
            headers=bearer(agent_token),
        ).status_code
        == 403
    )
    assert (
        client.delete(f"{FAQS}/{faq['id']}", headers=bearer(customer_token)).status_code
        == 403
    )
    assert (
        client.post(
            f"{FAQS}/categories",
            json={"name": "Forbidden category"},
            headers=bearer(agent_token),
        ).status_code
        == 403
    )

    deleted = client.delete(f"{FAQS}/{faq['id']}", headers=bearer(admin_token))
    assert deleted.status_code == 200, deleted.text
    assert client.get(f"{FAQS}/{faq['id']}").status_code == 404
    assert audit_count(db, "FAQ_DELETED") == 1
