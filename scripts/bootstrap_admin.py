"""One-time initial administrator bootstrap.

This script is intentionally outside the public API. It refuses to run when an
active administrator already exists, and it never logs a supplied password.
"""

import os
import secrets
import sys
from datetime import UTC, datetime
from pathlib import Path

API_DIR = Path(__file__).resolve().parents[1] / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from sqlalchemy import create_engine, text  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db.seed import seed_lookup_data  # noqa: E402
from app.models import Notification, User  # noqa: E402
from app.models.enums import NotificationType  # noqa: E402
from app.repositories import auth as auth_repository  # noqa: E402
from app.repositories import users as user_repository  # noqa: E402
from app.services.users import LAST_ADMIN_LOCK_KEY  # noqa: E402


def bootstrap_admin(
    session: Session,
    *,
    email: str,
    password: str,
    first_name: str,
    last_name: str,
) -> User:
    """Create the first administrator, or refuse if one already exists."""
    seed_lookup_data(session)

    # Serialize with account lifecycle operations that can change admin count.
    session.execute(
        text("SELECT pg_advisory_xact_lock(:key)"), {"key": LAST_ADMIN_LOCK_KEY}
    )

    admin_role = user_repository.get_role_by_name(session, "ADMIN", for_update=True)
    if admin_role is None:
        raise RuntimeError("ADMIN role is missing after lookup-data seed")

    active_admin_count = user_repository.count_active_admins(session, admin_role.id)
    if active_admin_count:
        raise RuntimeError(
            "Bootstrap refused: an active administrator already exists"
        )

    normalized_email = email.strip().lower()
    if "@" not in normalized_email:
        raise RuntimeError("BOOTSTRAP_ADMIN_EMAIL must be a valid email address")
    if auth_repository.get_user_by_email(session, normalized_email) is not None:
        raise RuntimeError("Bootstrap refused: that email already belongs to an account")

    user = auth_repository.create_user(
        session,
        role_id=admin_role.id,
        email=normalized_email,
        password_hash=hash_password(password),
        first_name=first_name,
        last_name=last_name or None,
    )
    user.is_verified = True
    session.flush()

    user_repository.record_account_audit(
        session,
        actor_id=user.id,
        action="ADMIN_CREATED",
        user_id=user.id,
        details={"role": "ADMIN", "bootstrap": True},
    )
    session.add(
        Notification(
            user_id=user.id,
            title="Your KnowBase administrator account was created",
            message=(
                "You can sign in to the admin portal with the credentials provided "
                "during bootstrap."
            ),
            notification_type=NotificationType.ACCOUNT_CREATED,
            is_read=False,
            created_at=datetime.now(UTC),
        )
    )
    session.commit()
    session.refresh(user)
    return user


def main() -> None:
    """Read one-time bootstrap values from the environment and create the admin."""
    email = os.environ.get("BOOTSTRAP_ADMIN_EMAIL", "").strip()
    if not email:
        raise RuntimeError("BOOTSTRAP_ADMIN_EMAIL must be set for bootstrap")

    supplied_password = os.environ.get("BOOTSTRAP_ADMIN_PASSWORD")
    generated_password = not supplied_password
    password = supplied_password or secrets.token_urlsafe(24)
    if len(password) < 12:
        raise RuntimeError("Bootstrap password must contain at least 12 characters")

    engine = create_engine(get_settings().database_url, pool_pre_ping=True, future=True)
    try:
        with Session(engine) as session:
            user = bootstrap_admin(
                session,
                email=email,
                password=password,
                first_name=os.environ.get("BOOTSTRAP_ADMIN_FIRST_NAME", "Initial"),
                last_name=os.environ.get("BOOTSTRAP_ADMIN_LAST_NAME", "Administrator"),
            )
    finally:
        engine.dispose()

    print(f"BOOTSTRAP_ADMIN_EMAIL={user.email}")
    if generated_password:
        print("Save this generated password now; it is displayed only once.")
        print(f"BOOTSTRAP_ADMIN_PASSWORD={password}")
    else:
        print("BOOTSTRAP_ADMIN_PASSWORD was supplied and is not displayed.")
    print("BOOTSTRAP_ADMIN_ROLE=ADMIN")


if __name__ == "__main__":
    main()
