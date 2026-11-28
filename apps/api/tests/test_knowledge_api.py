"""Knowledge-base API, publishing, sanitization, and authorization tests."""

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
from app.models import AuditLog, Base, KnowledgeCategory, Role
from app.repositories import auth as auth_repository

AUTH = "/api/v1/auth"
KNOWLEDGE = "/api/v1/knowledge"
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


def category_id(db: Session, slug: str = "getting-started") -> uuid.UUID:
    category = db.scalar(
        select(KnowledgeCategory).where(KnowledgeCategory.slug == slug)
    )
    assert category is not None
    return category.id


def create_article(
    client: TestClient,
    token: str,
    *,
    title: str,
    content: str = "<p>Article body</p>",
    status: str = "DRAFT",
    category: uuid.UUID | None = None,
    tags: list[str] | None = None,
    summary: str | None = None,
    is_featured: bool = False,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "title": title,
        "content": content,
        "status": status,
        "is_featured": is_featured,
    }
    if category is not None:
        payload["category_id"] = str(category)
    if tags is not None:
        payload["tags"] = tags
    if summary is not None:
        payload["summary"] = summary
    response = client.post(
        f"{KNOWLEDGE}/articles", json=payload, headers=bearer(token)
    )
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


def test_public_article_visibility_publishing_and_related_articles(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    token = token_for(client, admin.email)
    kb_category = category_id(db)

    draft = create_article(
        client, token, title="Draft guide", category=kb_category
    )
    published = create_article(
        client,
        token,
        title="Published guide",
        category=kb_category,
        status="PUBLISHED",
        tags=["account", "password"],
    )

    listing = client.get(f"{KNOWLEDGE}/articles")
    assert listing.status_code == 200
    assert [item["slug"] for item in listing.json()["data"]] == [published["slug"]]
    assert all(item["status"] == "PUBLISHED" for item in listing.json()["data"])

    detail = client.get(f"{KNOWLEDGE}/articles/{published['slug']}")
    assert detail.status_code == 200, detail.text
    assert detail.json()["data"]["content"] == "<p>Article body</p>"
    assert {tag["name"] for tag in detail.json()["data"]["tags"]} == {
        "account",
        "password",
    }
    assert detail.json()["data"]["author"]["first_name"] == "Admin"

    assert (
        client.get(f"{KNOWLEDGE}/articles/{draft['slug']}").status_code == 404
    )

    related = create_article(
        client,
        token,
        title="Related guide",
        category=kb_category,
        status="PUBLISHED",
        tags=["account"],
    )
    detail = client.get(f"{KNOWLEDGE}/articles/{published['slug']}")
    related_slugs = [
        item["slug"] for item in detail.json()["data"]["related_articles"]
    ]
    assert related["slug"] in related_slugs
    assert published["slug"] not in related_slugs

    published_response = client.post(
        f"{KNOWLEDGE}/articles/{draft['id']}/publish", headers=bearer(token)
    )
    assert published_response.status_code == 200, published_response.text
    assert (
        client.get(f"{KNOWLEDGE}/articles/{draft['slug']}").status_code == 200
    )

    unpublished = client.patch(
        f"{KNOWLEDGE}/articles/{draft['id']}",
        json={"status": "DRAFT"},
        headers=bearer(token),
    )
    assert unpublished.status_code == 200, unpublished.text
    assert unpublished.json()["data"]["published_at"] is None
    assert client.get(f"{KNOWLEDGE}/articles/{draft['slug']}").status_code == 404

    archived = client.post(
        f"{KNOWLEDGE}/articles/{draft['id']}/archive", headers=bearer(token)
    )
    assert archived.status_code == 200, archived.text
    assert client.get(f"{KNOWLEDGE}/articles/{draft['slug']}").status_code == 404
    assert audit_count(db, "KNOWLEDGE_ARTICLE_PUBLISHED") >= 1
    assert audit_count(db, "KNOWLEDGE_ARTICLE_UNPUBLISHED") >= 1
    assert audit_count(db, "KNOWLEDGE_ARTICLE_ARCHIVED") >= 1


def test_article_search_filters_and_pagination(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    token = token_for(client, admin.email)
    billing = category_id(db, "account-and-billing")
    getting_started = category_id(db, "getting-started")

    create_article(
        client,
        token,
        title="Billing basics",
        status="PUBLISHED",
        category=billing,
        tags=["billing"],
        is_featured=True,
    )
    create_article(
        client,
        token,
        title="Billing advanced",
        status="PUBLISHED",
        category=billing,
        tags=["billing"],
    )
    create_article(
        client,
        token,
        title="Getting started",
        status="PUBLISHED",
        category=getting_started,
    )
    create_article(client, token, title="Internal draft")

    search = client.get(f"{KNOWLEDGE}/articles", params={"search": "billing"})
    assert search.status_code == 200
    assert {item["title"] for item in search.json()["data"]} == {
        "Billing basics",
        "Billing advanced",
    }

    by_category = client.get(
        f"{KNOWLEDGE}/articles", params={"category_id": str(billing)}
    )
    assert len(by_category.json()["data"]) == 2

    by_tag = client.get(f"{KNOWLEDGE}/articles", params={"tag": "billing"})
    assert len(by_tag.json()["data"]) == 2

    featured = client.get(f"{KNOWLEDGE}/articles", params={"featured": "true"})
    assert [item["title"] for item in featured.json()["data"]] == ["Billing basics"]

    page_one = client.get(
        f"{KNOWLEDGE}/articles", params={"page": 1, "page_size": 1}
    )
    assert page_one.json()["pagination"] == {
        "page": 1,
        "page_size": 1,
        "total_items": 3,
        "total_pages": 3,
    }
    page_two = client.get(
        f"{KNOWLEDGE}/articles", params={"page": 2, "page_size": 1}
    )
    assert page_two.json()["data"][0]["slug"] != page_one.json()["data"][0]["slug"]


def test_content_sanitization_duplicate_slugs_and_validation(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    token = token_for(client, admin.email)

    article = create_article(
        client,
        token,
        title="<b>Safe</b> title",
        summary="<script>alert(1)</script>Summary",
        content=(
            "<p>Hello</p><script>alert(1)</script>"
            '<a href="javascript:alert(1)" onclick="bad()">bad link</a>'
            '<a href="https://example.com" title="ok">good link</a>'
        ),
        status="PUBLISHED",
    )
    assert article["title"] == "Safe title"
    assert article["summary"] == "Summary"
    detail = client.get(f"{KNOWLEDGE}/articles/{article['slug']}")
    content = detail.json()["data"]["content"]
    assert "<script" not in content
    assert "alert(1)" not in content
    assert "onclick" not in content
    assert "javascript:" not in content
    assert 'href="https://example.com"' in content

    invalid_status = client.post(
        f"{KNOWLEDGE}/articles",
        json={"title": "Invalid", "content": "<p>Body</p>", "status": "REVIEW"},
        headers=bearer(token),
    )
    assert invalid_status.status_code == 422

    extra_field = client.post(
        f"{KNOWLEDGE}/articles",
        json={
            "title": "Invalid",
            "content": "<p>Body</p>",
            "author_id": str(admin.id),
        },
        headers=bearer(token),
    )
    assert extra_field.status_code == 422

    empty_content = client.post(
        f"{KNOWLEDGE}/articles",
        json={"title": "Empty", "content": "<script>only script</script>"},
        headers=bearer(token),
    )
    assert empty_content.status_code == 422

    first = create_article(client, token, title="Duplicate title")
    second = create_article(client, token, title="Duplicate title")
    assert first["slug"] == "duplicate-title"
    assert second["slug"] == "duplicate-title-2"


def test_admin_category_and_tag_management(client: TestClient, db: Session) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    token = token_for(client, admin.email)
    initial_categories = client.get(f"{KNOWLEDGE}/categories")
    assert initial_categories.status_code == 200
    initial_slugs = {item["slug"] for item in initial_categories.json()["data"]}

    created = client.post(
        f"{KNOWLEDGE}/categories",
        json={"name": "New Category", "description": "<b>Description</b>"},
        headers=bearer(token),
    )
    assert created.status_code == 201, created.text
    category = created.json()["data"]
    assert category["slug"] == "new-category"
    assert category["description"] == "Description"

    updated = client.patch(
        f"{KNOWLEDGE}/categories/{category['id']}",
        json={"name": "Renamed Category"},
        headers=bearer(token),
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["data"]["name"] == "Renamed Category"
    assert updated.json()["data"]["slug"] == "new-category"

    create_article(
        client,
        token,
        title="Tagged article",
        category=category_id(db),
        tags=["shared"],
    )
    duplicate_tag = client.post(
        f"{KNOWLEDGE}/tags", json={"name": "shared"}, headers=bearer(token)
    )
    assert duplicate_tag.status_code == 409

    unused = client.post(
        f"{KNOWLEDGE}/tags", json={"name": "unused"}, headers=bearer(token)
    )
    assert unused.status_code == 201
    deleted_tag = client.delete(
        f"{KNOWLEDGE}/tags/{unused.json()['data']['id']}", headers=bearer(token)
    )
    assert deleted_tag.status_code == 200

    tags = client.get(f"{KNOWLEDGE}/tags", headers=bearer(token))
    assigned_tag = next(
        item for item in tags.json()["data"] if item["name"] == "shared"
    )
    assigned_delete = client.delete(
        f"{KNOWLEDGE}/tags/{assigned_tag['id']}", headers=bearer(token)
    )
    assert assigned_delete.status_code == 409

    deactivated = client.delete(
        f"{KNOWLEDGE}/categories/{category['id']}", headers=bearer(token)
    )
    assert deactivated.status_code == 200
    public_categories = client.get(f"{KNOWLEDGE}/categories")
    public_slugs = {item["slug"] for item in public_categories.json()["data"]}
    assert "new-category" not in public_slugs
    assert initial_slugs.issubset(public_slugs)

    assert audit_count(db, "KNOWLEDGE_CATEGORY_CREATED") == 1
    assert audit_count(db, "KNOWLEDGE_CATEGORY_UPDATED") == 1
    assert audit_count(db, "KNOWLEDGE_CATEGORY_DEACTIVATED") == 1
    assert audit_count(db, "KNOWLEDGE_TAG_CREATED") >= 1
    assert audit_count(db, "KNOWLEDGE_TAG_DELETED") == 1


def test_article_management_requires_content_permission(
    client: TestClient, db: Session
) -> None:
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    admin_token = token_for(client, admin.email)
    customer_token = token_for(client, customer.email)
    agent_token = token_for(client, agent.email)
    article = create_article(client, admin_token, title="Protected article")

    assert (
        client.post(
            f"{KNOWLEDGE}/articles",
            json={"title": "Forbidden", "content": "<p>Body</p>"},
            headers=bearer(customer_token),
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"{KNOWLEDGE}/articles",
            json={"title": "Forbidden", "content": "<p>Body</p>"},
            headers=bearer(agent_token),
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"{KNOWLEDGE}/articles/{article['id']}",
            json={"title": "Forbidden"},
            headers=bearer(customer_token),
        ).status_code
        == 403
    )
    assert (
        client.delete(
            f"{KNOWLEDGE}/articles/{article['id']}", headers=bearer(agent_token)
        ).status_code
        == 403
    )
    assert (
        client.get(f"{KNOWLEDGE}/tags", headers=bearer(customer_token)).status_code
        == 403
    )

    updated = client.patch(
        f"{KNOWLEDGE}/articles/{article['id']}",
        json={"status": "PUBLISHED", "title": "Approved article"},
        headers=bearer(admin_token),
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["data"]["title"] == "Approved article"
    assert updated.json()["data"]["published_at"] is not None

    deleted = client.delete(
        f"{KNOWLEDGE}/articles/{article['id']}", headers=bearer(admin_token)
    )
    assert deleted.status_code == 200, deleted.text
    assert client.get(f"{KNOWLEDGE}/articles/{article['slug']}").status_code == 404
    assert audit_count(db, "KNOWLEDGE_ARTICLE_DELETED") == 1
