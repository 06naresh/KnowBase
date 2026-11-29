"""Authentication endpoint, token, session, and CSRF tests."""

import re
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import unquote

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_email_sender
from app.core.config import get_settings
from app.core.security import create_csrf_token, hash_token
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import Base, User, UserSession
from app.repositories import auth as auth_repository

AUTH_PREFIX = "/api/v1/auth"
PASSWORD = "ExamplePassword123!"


class CapturingEmailSender:
    """Test double that retains reset messages without sending real email."""

    def __init__(self) -> None:
        self.messages: list[tuple[str, str, str]] = []

    def send(self, recipient: str, subject: str, body: str) -> None:
        self.messages.append((recipient, subject, body))


@pytest.fixture
def email_sender() -> CapturingEmailSender:
    return CapturingEmailSender()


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
def client(db: Session, email_sender: CapturingEmailSender) -> TestClient:
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_email_sender] = lambda: email_sender
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def origin() -> str:
    return get_settings().allowed_cors_origins[0]


def register(client: TestClient, email: str = "customer@example.com", **overrides):
    payload = {
        "first_name": "Alex",
        "last_name": "Morgan",
        "email": email,
        "password": PASSWORD,
    }
    payload.update(overrides)
    return client.post(f"{AUTH_PREFIX}/register", json=payload)


def login(client: TestClient, email: str = "customer@example.com", password: str = PASSWORD):
    return client.post(
        f"{AUTH_PREFIX}/login", json={"email": email, "password": password}
    )


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def current_session(db: Session, user_id: uuid.UUID) -> UserSession:
    return db.scalar(
        select(UserSession)
        .where(UserSession.user_id == user_id)
        .order_by(UserSession.created_at.desc())
    )


def expired_access_token(settings, user_id: uuid.UUID, session_id: uuid.UUID) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "typ": "access",
        "iat": now - timedelta(minutes=20),
        "nbf": now - timedelta(minutes=20),
        "exp": now - timedelta(minutes=5),
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "jti": str(uuid.uuid4()),
        "sid": str(session_id),
        "role": "CUSTOMER",
    }
    return jwt.encode(payload, settings.jwt_private_key, algorithm=settings.jwt_algorithm)


def signed_access_like_token(settings, **overrides) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(uuid.uuid4()),
        "typ": "access",
        "iat": now,
        "nbf": now,
        "exp": now + timedelta(minutes=15),
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "jti": str(uuid.uuid4()),
        "sid": str(uuid.uuid4()),
        "role": "CUSTOMER",
    }
    payload.update(overrides)
    return jwt.encode(payload, settings.jwt_private_key, algorithm=settings.jwt_algorithm)


def test_registration_creates_customer(client: TestClient, db: Session) -> None:
    response = register(client)

    assert response.status_code == 201
    data = response.json()["data"]
    assert data["role"] == "CUSTOMER"
    assert data["email"] == "customer@example.com"
    assert "password" not in data

    user = db.scalar(select(User).where(User.email == data["email"]))
    assert user is not None
    assert user.role.name == "CUSTOMER"
    assert user.password_hash != PASSWORD
    assert user.password_hash.startswith("$argon2")


@pytest.mark.parametrize("privileged_role", ["ADMIN", "AGENT"])
def test_public_registration_rejects_privileged_fields(
    client: TestClient, db: Session, privileged_role: str
) -> None:
    email = f"privileged-{privileged_role.lower()}@example.com"

    response = register(client, email=email, role=privileged_role)

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert db.scalar(select(User).where(User.email == email)) is None


def test_no_public_administrator_registration_route(client: TestClient) -> None:
    paths = [route.path.lower() for route in app.routes]

    assert not any("register" in path and "admin" in path for path in paths)

    response = client.post(
        f"{AUTH_PREFIX}/register-admin",
        json={
            "first_name": "Root",
            "email": "root@example.com",
            "password": PASSWORD,
        },
    )

    assert response.status_code == 404


def test_duplicate_registration_is_rejected(client: TestClient) -> None:
    assert register(client).status_code == 201

    response = register(client)

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "RESOURCE_CONFLICT"


def test_valid_login_sets_cookie_only_refresh_credential(
    client: TestClient, db: Session
) -> None:
    register(client)

    response = login(client)

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["token_type"] == "bearer"
    assert data["expires_in"] == get_settings().access_token_expire_minutes * 60
    assert data["user"]["role"] == "CUSTOMER"
    assert "refresh_token" not in data

    cookies = response.headers.get_list("set-cookie")
    refresh_cookie = next(
        cookie for cookie in cookies if cookie.startswith("knowbase_refresh=")
    )
    csrf_cookie = next(
        cookie for cookie in cookies if cookie.startswith("knowbase_csrf=")
    )
    assert "httponly" in refresh_cookie.lower()
    assert "httponly" not in csrf_cookie.lower()
    assert "path=/api/v1/auth" in refresh_cookie.lower()


def test_invalid_login_is_rejected(client: TestClient) -> None:
    register(client)

    wrong_password = login(client, password="WrongPassword123!")
    unknown_email = login(client, email="missing@example.com")

    assert wrong_password.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_password.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_protected_endpoint_rejects_unauthenticated_request(client: TestClient) -> None:
    response = client.get(f"{AUTH_PREFIX}/me")

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_expired_access_token_is_rejected(
    client: TestClient, db: Session
) -> None:
    register(client)
    login_response = login(client)
    user = db.scalar(select(User).where(User.email == "customer@example.com"))
    session = current_session(db, user.id)
    token = expired_access_token(get_settings(), user.id, session.id)

    response = client.get(f"{AUTH_PREFIX}/me", headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "TOKEN_EXPIRED"


@pytest.mark.parametrize(
    "overrides",
    [
        {"aud": "wrong-audience"},
        {"iss": "wrong-issuer"},
        {"typ": "refresh"},
    ],
)
def test_access_token_claim_validation_rejects_invalid_tokens(
    client: TestClient, overrides: dict[str, str]
) -> None:
    token = signed_access_like_token(get_settings(), **overrides)

    response = client.get(f"{AUTH_PREFIX}/me", headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_tampered_access_token_signature_is_rejected(client: TestClient) -> None:
    register(client)
    token = login(client).json()["data"]["access_token"]
    replacement = "A" if token[-1] != "A" else "B"
    tampered = token[:-1] + replacement

    response = client.get(f"{AUTH_PREFIX}/me", headers=bearer(tampered))

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_refresh_rotates_tokens_and_revokes_previous_session(
    client: TestClient, db: Session, origin: str
) -> None:
    register(client)
    login_response = login(client)
    old_access = login_response.json()["data"]["access_token"]
    old_refresh = client.cookies.get("knowbase_refresh")
    old_csrf = client.cookies.get("knowbase_csrf")

    response = client.post(
        f"{AUTH_PREFIX}/refresh",
        headers={"Origin": origin, "X-CSRF-Token": old_csrf},
    )

    assert response.status_code == 200
    new_access = response.json()["data"]["access_token"]
    new_refresh = client.cookies.get("knowbase_refresh")
    assert new_access != old_access
    assert new_refresh != old_refresh

    old_session = db.scalar(
        select(UserSession).where(
            UserSession.refresh_token_hash == hash_token(old_refresh)
        )
    )
    new_session = db.scalar(
        select(UserSession).where(
            UserSession.refresh_token_hash == hash_token(new_refresh)
        )
    )
    assert old_session.revoked_at is not None
    assert new_session.revoked_at is None
    assert new_session.token_family_id == old_session.token_family_id


def test_refresh_requires_valid_csrf_token(
    client: TestClient, origin: str
) -> None:
    register(client)
    login(client)

    response = client.post(f"{AUTH_PREFIX}/refresh", headers={"Origin": origin})

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "PERMISSION_DENIED"


def test_refresh_rejects_untrusted_origin(
    client: TestClient, origin: str
) -> None:
    register(client)
    login(client)
    csrf = client.cookies.get("knowbase_csrf")

    response = client.post(
        f"{AUTH_PREFIX}/refresh",
        headers={"Origin": "https://malicious.example", "X-CSRF-Token": csrf},
    )

    assert response.status_code == 403


def test_refresh_token_reuse_revokes_token_family(
    client: TestClient, db: Session, origin: str
) -> None:
    register(client)
    login_response = login(client)
    old_access = login_response.json()["data"]["access_token"]
    old_refresh = client.cookies.get("knowbase_refresh")
    old_csrf = client.cookies.get("knowbase_csrf")

    rotation = client.post(
        f"{AUTH_PREFIX}/refresh",
        headers={"Origin": origin, "X-CSRF-Token": old_csrf},
    )
    assert rotation.status_code == 200
    new_access = rotation.json()["data"]["access_token"]

    client.cookies.set("knowbase_refresh", old_refresh)
    reuse = client.post(
        f"{AUTH_PREFIX}/refresh",
        headers={"Origin": origin, "X-CSRF-Token": old_csrf},
    )

    assert reuse.status_code == 401
    assert all(
        session.revoked_at is not None
        for session in db.scalars(select(UserSession)).all()
    )
    new_access_response = client.get(
        f"{AUTH_PREFIX}/me", headers=bearer(new_access)
    )
    assert new_access_response.status_code == 401
    assert old_access != new_access


def test_expired_refresh_token_is_rejected(
    client: TestClient, db: Session, origin: str
) -> None:
    settings = get_settings()
    register(client)
    user = db.scalar(select(User).where(User.email == "customer@example.com"))
    raw_refresh = "expired-refresh-token-value"
    session = auth_repository.create_session(
        db,
        user_id=user.id,
        refresh_token_hash=hash_token(raw_refresh),
        token_family_id=uuid.uuid4(),
        expires_at=datetime.now(UTC) - timedelta(minutes=1),
        device_summary=None,
    )
    csrf = create_csrf_token(settings, session.id)
    db.commit()

    client.cookies.set(settings.refresh_cookie_name, raw_refresh)
    response = client.post(
        f"{AUTH_PREFIX}/refresh",
        headers={"Origin": origin, "X-CSRF-Token": csrf},
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_logout_revokes_session_and_clears_cookies(
    client: TestClient, db: Session, origin: str
) -> None:
    register(client)
    login_response = login(client)
    access_token = login_response.json()["data"]["access_token"]
    csrf = client.cookies.get("knowbase_csrf")
    user = db.scalar(select(User).where(User.email == "customer@example.com"))

    response = client.post(
        f"{AUTH_PREFIX}/logout",
        headers=bearer(access_token)
        | {"Origin": origin, "X-CSRF-Token": csrf},
    )

    assert response.status_code == 200
    assert current_session(db, user.id).revoked_at is not None
    assert client.cookies.get("knowbase_refresh") is None
    assert client.cookies.get("knowbase_csrf") is None
    assert client.get(f"{AUTH_PREFIX}/me", headers=bearer(access_token)).status_code == 401


def test_logout_requires_csrf_token(
    client: TestClient, origin: str
) -> None:
    register(client)
    access_token = login(client).json()["data"]["access_token"]

    response = client.post(
        f"{AUTH_PREFIX}/logout",
        headers=bearer(access_token) | {"Origin": origin},
    )

    assert response.status_code == 403


def test_password_reset_is_single_use_and_revokes_sessions(
    client: TestClient, db: Session, email_sender: CapturingEmailSender
) -> None:
    register(client)
    old_access = login(client).json()["data"]["access_token"]

    request = client.post(
        f"{AUTH_PREFIX}/forgot-password", json={"email": "customer@example.com"}
    )
    assert request.status_code == 200
    assert len(email_sender.messages) == 1
    token = unquote(re.search(r"token=([^&\s]+)", email_sender.messages[0][2]).group(1))

    reset = client.post(
        f"{AUTH_PREFIX}/reset-password",
        json={"token": token, "password": "NewExamplePassword123!"},
    )
    assert reset.status_code == 200
    assert all(
        session.revoked_at is not None
        for session in db.scalars(select(UserSession)).all()
    )
    assert client.get(f"{AUTH_PREFIX}/me", headers=bearer(old_access)).status_code == 401

    reuse = client.post(
        f"{AUTH_PREFIX}/reset-password",
        json={"token": token, "password": "AnotherExamplePassword123!"},
    )
    assert reuse.status_code == 400
    assert login(client).status_code == 401
    assert login(client, password="NewExamplePassword123!").status_code == 200


def test_forgot_password_does_not_reveal_account_existence(
    client: TestClient, email_sender: CapturingEmailSender
) -> None:
    response = client.post(
        f"{AUTH_PREFIX}/forgot-password", json={"email": "missing@example.com"}
    )

    assert response.status_code == 200
    assert email_sender.messages == []


def test_inactive_account_cannot_authenticate_or_continue_session(
    client: TestClient, db: Session, origin: str
) -> None:
    register(client)
    access_token = login(client).json()["data"]["access_token"]
    csrf = client.cookies.get("knowbase_csrf")
    user = db.scalar(select(User).where(User.email == "customer@example.com"))
    user.is_active = False
    db.commit()

    assert login(client).status_code == 401
    assert client.get(f"{AUTH_PREFIX}/me", headers=bearer(access_token)).status_code == 401
    refresh = client.post(
        f"{AUTH_PREFIX}/refresh",
        headers={"Origin": origin, "X-CSRF-Token": csrf},
    )
    assert refresh.status_code == 401


def test_readiness_endpoint_reports_database_connectivity(client: TestClient) -> None:
    response = client.get("/api/v1/ready")

    assert response.status_code == 200
    assert response.json()["status"] == "ready"
