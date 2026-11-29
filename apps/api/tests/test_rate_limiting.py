"""Phase 13 shared rate-limit storage and enforcement tests."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.rate_limiting import RateLimitRule, consume_rate_limit
from app.core.security import hash_password
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import Base
from app.repositories import auth as auth_repository
from app.repositories import users as user_repository

EMAIL = "rate-limit@example.com"
PASSWORD = "ExamplePassword123!"


@pytest.fixture
def db_engine():
    settings = get_settings()
    assert settings.test_database_url, "TEST_DATABASE_URL must be configured"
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
def client(db: Session, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    settings = get_settings()
    monkeypatch.setattr(settings, "rate_limit_enabled", True)
    monkeypatch.setattr(settings, "rate_limit_login_account_per_15m", 1)
    monkeypatch.setattr(settings, "rate_limit_login_ip_per_minute", 1000)

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_shared_counter_blocks_after_limit(db: Session) -> None:
    rule = RateLimitRule("unit_test", "identity", 2, 60)

    assert consume_rate_limit(db, rule) is None
    assert consume_rate_limit(db, rule) is None

    retry_after = consume_rate_limit(db, rule)
    assert retry_after is not None
    assert 1 <= retry_after <= 60


def test_login_endpoint_returns_429_with_retry_after(
    client: TestClient, db: Session
) -> None:
    role = user_repository.get_role_by_name(db, "CUSTOMER")
    assert role is not None
    auth_repository.create_user(
        db,
        role_id=role.id,
        email=EMAIL,
        password_hash=hash_password(PASSWORD),
        first_name="Rate",
        last_name="Limit",
    )
    db.commit()

    payload = {"email": EMAIL, "password": "WrongPassword123!"}
    first = client.post("/api/v1/auth/login", json=payload)
    second = client.post("/api/v1/auth/login", json=payload)

    assert first.status_code == 401
    assert second.status_code == 429
    assert second.json()["error"]["code"] == "RATE_LIMITED"
    assert int(second.headers["Retry-After"]) >= 1
    assert second.headers["x-content-type-options"] == "nosniff"
