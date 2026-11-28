"""Database schema, constraint, and seed-data tests."""

from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, func, inspect, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.seed import seed_lookup_data
from app.models import (
    AuditLog,
    Base,
    KnowledgeArticle,
    Permission,
    Role,
    RolePermission,
    Ticket,
    TicketAssignment,
    TicketAttachment,
    TicketInternalNote,
    TicketMessage,
    User,
    UserSession,
)

EXPECTED_TABLES = {
    "roles",
    "permissions",
    "role_permissions",
    "users",
    "user_profiles",
    "user_sessions",
    "ticket_categories",
    "tickets",
    "ticket_messages",
    "ticket_internal_notes",
    "ticket_assignments",
    "ticket_status_history",
    "ticket_attachments",
    "knowledge_categories",
    "knowledge_articles",
    "knowledge_tags",
    "article_tags",
    "faq_categories",
    "faqs",
    "notifications",
    "password_reset_tokens",
    "audit_logs",
}


@pytest.fixture
def db_engine():
    """Create a fresh schema in the dedicated local test database."""
    settings = get_settings()
    assert settings.test_database_url, "TEST_DATABASE_URL must be configured"
    assert settings.test_database_url != settings.database_url, (
        "TEST_DATABASE_URL must be a separate database"
    )
    engine = create_engine(settings.test_database_url)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def db(db_engine) -> Session:
    with Session(db_engine) as session:
        yield session
        session.rollback()


def make_user(session: Session, email: str = "customer@example.com") -> User:
    role = session.scalar(select(Role).where(Role.name == "CUSTOMER"))
    if role is None:
        role = Role(name="CUSTOMER")
        session.add(role)
        session.flush()
    user = User(
        role_id=role.id,
        email=email,
        password_hash="not-a-real-hash",
        first_name="Test",
    )
    session.add(user)
    session.flush()
    return user


def make_ticket(session: Session, customer: User, **overrides) -> Ticket:
    ticket = Ticket(
        customer_id=customer.id,
        subject="Test ticket",
        description="Test description",
        **overrides,
    )
    session.add(ticket)
    session.flush()
    return ticket


def test_all_approved_tables_exist(db_engine) -> None:
    inspector = inspect(db_engine)

    assert EXPECTED_TABLES.issubset(set(inspector.get_table_names()))


def test_unique_email_constraint_is_enforced(db: Session) -> None:
    make_user(db)
    duplicate = User(
        role_id=db.scalar(select(Role.id).limit(1)),
        email="customer@example.com",
        password_hash="not-a-real-hash",
        first_name="Duplicate",
    )
    db.add(duplicate)

    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_invalid_ticket_status_is_rejected(db: Session) -> None:
    customer = make_user(db)

    with pytest.raises(IntegrityError):
        make_ticket(db, customer, status="NOT_A_STATUS")
        db.commit()
    db.rollback()


def test_invalid_ticket_priority_is_rejected(db: Session) -> None:
    customer = make_user(db)

    with pytest.raises(IntegrityError):
        make_ticket(db, customer, priority="NOT_A_PRIORITY")
        db.commit()
    db.rollback()


def test_ticket_numbers_are_generated(db: Session) -> None:
    customer = make_user(db)
    first = make_ticket(db, customer)
    second = make_ticket(db, customer)

    assert first.ticket_number != second.ticket_number


def test_public_messages_and_internal_notes_are_separate(db_engine) -> None:
    columns = inspect(db_engine).get_columns

    assert {column["name"] for column in columns("ticket_messages")} >= {
        "id",
        "ticket_id",
        "sender_id",
        "message",
    }
    assert {column["name"] for column in columns("ticket_internal_notes")} >= {
        "id",
        "ticket_id",
        "author_id",
        "note",
    }
    assert "note" not in {column["name"] for column in columns("ticket_messages")}


def test_only_one_active_assignment_per_ticket(db: Session) -> None:
    customer = make_user(db)
    ticket = make_ticket(db, customer)
    now = datetime.now(UTC)

    db.add(
        TicketAssignment(
            ticket_id=ticket.id,
            assigned_by=customer.id,
            assigned_to=customer.id,
            assigned_at=now,
        )
    )
    db.flush()
    db.add(
        TicketAssignment(
            ticket_id=ticket.id,
            assigned_by=customer.id,
            assigned_to=None,
            assigned_at=now + timedelta(minutes=1),
        )
    )

    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_attachment_supports_bytea_metadata(db_engine) -> None:
    columns = {
        column["name"]: column["type"]
        for column in inspect(db_engine).get_columns("ticket_attachments")
    }

    assert {"ticket_id", "uploaded_by", "original_filename", "stored_filename"} <= set(
        columns
    )
    assert "BYTEA" in str(columns["file_data"]).upper()


def test_attachment_bytea_round_trip(db: Session) -> None:
    customer = make_user(db)
    ticket = make_ticket(db, customer)
    payload = b"%PDF-1.4\nPhase 2 attachment test"
    stored_filename = f"{uuid4().hex}.pdf"

    db.add(
        TicketAttachment(
            ticket_id=ticket.id,
            uploaded_by=customer.id,
            original_filename="example.pdf",
            stored_filename=stored_filename,
            content_type="application/pdf",
            file_size=len(payload),
            file_data=payload,
        )
    )
    db.commit()
    db.expire_all()

    stored = db.scalar(
        select(TicketAttachment).where(
            TicketAttachment.stored_filename == stored_filename
        )
    )

    assert stored is not None
    assert bytes(stored.file_data) == payload


def test_session_table_stores_only_hashed_refresh_tokens(db_engine) -> None:
    column_names = {
        column["name"] for column in inspect(db_engine).get_columns("user_sessions")
    }

    assert "refresh_token_hash" in column_names
    assert "token_family_id" in column_names
    assert "revoked_at" in column_names
    assert "refresh_token" not in column_names


def test_user_session_persists_hashed_refresh_token(db: Session) -> None:
    user = make_user(db)
    family_id = uuid4()
    token_hash = "sha256:test-refresh-token-hash"

    db.add(
        UserSession(
            user_id=user.id,
            refresh_token_hash=token_hash,
            token_family_id=family_id,
            expires_at=datetime.now(UTC) + timedelta(days=1),
        )
    )
    db.commit()
    db.expire_all()

    stored = db.scalar(select(UserSession).where(UserSession.user_id == user.id))

    assert stored is not None
    assert stored.refresh_token_hash == token_hash
    assert stored.token_family_id == family_id
    assert stored.revoked_at is None


def test_user_lifecycle_columns_exist(db_engine) -> None:
    column_names = {
        column["name"] for column in inspect(db_engine).get_columns("users")
    }

    assert {"is_active", "deleted_at", "deleted_by", "deactivation_reason"} <= (
        column_names
    )


def test_deleted_by_foreign_key_does_not_cascade(db_engine) -> None:
    foreign_keys = inspect(db_engine).get_foreign_keys("users")
    deleted_by = next(
        fk for fk in foreign_keys if fk["constrained_columns"] == ["deleted_by"]
    )

    assert deleted_by["referred_table"] == "users"
    assert str(deleted_by["options"]["ondelete"]).upper() == "RESTRICT"


def test_key_query_indexes_exist(db_engine) -> None:
    inspector = inspect(db_engine)

    def index_names(table: str) -> set[str]:
        return {index["name"] for index in inspector.get_indexes(table)}

    assert {"ix_tickets_customer_created_at", "ix_tickets_status_priority"} <= index_names(
        "tickets"
    )
    assert "ix_ticket_messages_ticket_created_at" in index_names("ticket_messages")
    assert "ix_notifications_user_read_created_at" in index_names("notifications")
    assert "ix_audit_logs_actor_created_at" in index_names("audit_logs")


def test_audit_log_persists_structured_details(db: Session) -> None:
    actor = make_user(db)
    details = {"entity": "USER", "changes": {"is_active": True}}

    db.add(
        AuditLog(
            actor_id=actor.id,
            action="USER_CREATED",
            entity_type="USER",
            entity_id=actor.id,
            details=details,
            ip_address="127.0.0.1",
            created_at=datetime.now(UTC),
        )
    )
    db.commit()
    db.expire_all()

    stored = db.scalar(select(AuditLog).where(AuditLog.action == "USER_CREATED"))

    assert stored is not None
    assert stored.details == details
    assert str(stored.ip_address) == "127.0.0.1"


def test_invalid_article_status_is_rejected(db: Session) -> None:
    author = make_user(db)

    db.add(
        KnowledgeArticle(
            author_id=author.id,
            title="Invalid status article",
            slug="invalid-status-article",
            content="Content",
            status="NOT_A_STATUS",
        )
    )

    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def count_rows(session: Session, model: type) -> int:
    return int(session.scalar(select(func.count()).select_from(model)) or 0)


def test_seed_data_is_idempotent(db: Session) -> None:
    seed_lookup_data(db)
    first_counts = (
        count_rows(db, Role),
        count_rows(db, Permission),
        count_rows(db, RolePermission),
    )

    seed_lookup_data(db)
    second_counts = (
        count_rows(db, Role),
        count_rows(db, Permission),
        count_rows(db, RolePermission),
    )

    assert first_counts == second_counts
