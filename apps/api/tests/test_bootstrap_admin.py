"""Tests for the one-time administrator bootstrap script."""

import sys
from pathlib import Path
from typing import Any

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from scripts import bootstrap_admin as bootstrap_script  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.core.security import hash_password, verify_password  # noqa: E402
from app.db.seed import seed_lookup_data  # noqa: E402
from app.models import AuditLog, Base, Notification, User  # noqa: E402
from app.repositories import auth as auth_repository  # noqa: E402
from app.repositories import users as user_repository  # noqa: E402

BOOTSTRAP_PASSWORD = "BootstrapPassword123!"


@pytest.fixture
def engine() -> Any:
    """Create a fresh schema in the dedicated local test database."""
    settings = get_settings()
    assert settings.test_database_url, "TEST_DATABASE_URL must be configured"
    assert settings.test_database_url != settings.database_url
    engine = create_engine(settings.test_database_url)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


def test_bootstrap_creates_initial_admin(engine: Any) -> None:
    with Session(engine) as session:
        user = bootstrap_script.bootstrap_admin(
            session,
            email="Admin@Example.com",
            password=BOOTSTRAP_PASSWORD,
            first_name="Initial",
            last_name="Administrator",
        )

        assert user.email == "admin@example.com"
        assert user.is_active is True
        assert user.is_verified is True
        assert verify_password(user.password_hash, BOOTSTRAP_PASSWORD)
        assert user.role.name == "ADMIN"

        audit = session.scalar(select(AuditLog).where(AuditLog.entity_id == user.id))
        assert audit is not None
        assert audit.action == "ADMIN_CREATED"
        assert BOOTSTRAP_PASSWORD not in str(audit.details)

        notification = session.scalar(
            select(Notification).where(Notification.user_id == user.id)
        )
        assert notification is not None


def test_bootstrap_refuses_when_active_admin_exists(engine: Any) -> None:
    with Session(engine) as session:
        seed_lookup_data(session)
        admin_role = user_repository.get_role_by_name(session, "ADMIN")
        assert admin_role is not None
        existing = auth_repository.create_user(
            session,
            role_id=admin_role.id,
            email="existing-admin@example.com",
            password_hash=hash_password(BOOTSTRAP_PASSWORD),
            first_name="Existing",
            last_name="Administrator",
        )
        existing.is_verified = True
        session.commit()

    with Session(engine) as session:
        with pytest.raises(RuntimeError, match="active administrator already exists"):
            bootstrap_script.bootstrap_admin(
                session,
                email="another-admin@example.com",
                password=BOOTSTRAP_PASSWORD,
                first_name="Another",
                last_name="Administrator",
            )

    with Session(engine) as session:
        admin_role = user_repository.get_role_by_name(session, "ADMIN")
        assert admin_role is not None
        assert user_repository.count_active_admins(session, admin_role.id) == 1
        assert (
            session.scalar(
                select(func.count())
                .select_from(User)
                .where(User.email == "another-admin@example.com")
            )
            == 0
        )
