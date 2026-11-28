"""Ticket attachment validation, authorization, storage, and audit tests."""

import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.errors import ApiError
from app.core.file_validation import MAX_ATTACHMENT_SIZE_BYTES
from app.core.security import hash_password
from app.db.seed import seed_lookup_data
from app.main import app
from app.models import AuditLog, Base, Role, Ticket, TicketCategory, TicketAttachment
from app.repositories import attachments as attachment_repository
from app.repositories import auth as auth_repository
from app.services import attachments as attachment_service

TICKETS = "/api/v1/tickets"
AUTH = "/api/v1/auth"
PASSWORD = "ExamplePassword123!"

PDF_CONTENT = b"%PDF-1.4\nTicket attachment test document.\n%%EOF"
PNG_CONTENT = b"\x89PNG\r\n\x1a\nTicket attachment image content"
JPEG_CONTENT = b"\xff\xd8\xff\xe0Ticket attachment photo content"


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


def category_id(db: Session) -> uuid.UUID:
    category = db.scalar(select(TicketCategory).where(TicketCategory.is_active.is_(True)))
    assert category is not None
    return category.id


def create_ticket(client: TestClient, token: str, db: Session) -> dict:
    response = client.post(
        TICKETS,
        json={
            "subject": "Attachment workflow ticket",
            "description": "This ticket is used for attachment tests.",
            "category_id": str(category_id(db)),
        },
        headers=bearer(token),
    )
    assert response.status_code == 201, response.text
    return response.json()["data"]


def attachments_path(ticket_id: str) -> str:
    return f"{TICKETS}/{ticket_id}/attachments"


def upload(
    client: TestClient,
    token: str,
    ticket_id: str,
    *,
    filename: str = "report.pdf",
    content: bytes = PDF_CONTENT,
    content_type: str = "application/pdf",
) -> Any:
    return client.post(
        attachments_path(ticket_id),
        files={"file": (filename, content, content_type)},
        headers=bearer(token),
    )


def attachment_count(db: Session, ticket_id: uuid.UUID) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(TicketAttachment)
            .where(TicketAttachment.ticket_id == ticket_id)
        )
        or 0
    )


def audit_count(db: Session, action: str) -> int:
    return int(
        db.scalar(
            select(func.count())
            .select_from(AuditLog)
            .where(AuditLog.action == action)
        )
        or 0
    )


def test_customer_upload_list_metadata_download_and_audit(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    token = token_for(client, customer.email)
    ticket = create_ticket(client, token, db)

    uploaded = upload(client, token, ticket["id"])
    assert uploaded.status_code == 201, uploaded.text
    metadata = uploaded.json()["data"]
    assert "file_data" not in metadata
    assert metadata["original_filename"] == "report.pdf"
    assert metadata["content_type"] == "application/pdf"
    assert metadata["file_size"] == len(PDF_CONTENT)

    listing = client.get(attachments_path(ticket["id"]), headers=bearer(token))
    assert listing.status_code == 200
    assert [item["id"] for item in listing.json()["data"]] == [metadata["id"]]
    assert "file_data" not in listing.text

    detail = client.get(f"{TICKETS}/{ticket['id']}", headers=bearer(token))
    assert detail.status_code == 200
    assert detail.json()["data"]["attachments"][0]["id"] == metadata["id"]
    assert PDF_CONTENT.hex() not in detail.text

    single = client.get(
        f"{attachments_path(ticket['id'])}/{metadata['id']}", headers=bearer(token)
    )
    assert single.status_code == 200
    assert "file_data" not in single.text

    downloaded = client.get(
        f"{attachments_path(ticket['id'])}/{metadata['id']}/download",
        headers=bearer(token),
    )
    assert downloaded.status_code == 200
    assert downloaded.content == PDF_CONTENT
    assert downloaded.headers["content-type"] == "application/pdf"
    assert downloaded.headers["x-content-type-options"] == "nosniff"
    assert 'filename="report.pdf"' in downloaded.headers["content-disposition"]

    assert attachment_count(db, uuid.UUID(ticket["id"])) == 1
    assert audit_count(db, "TICKET_ATTACHMENT_UPLOADED") == 1


def test_upload_validation_rules_are_enforced(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    token = token_for(client, customer.email)
    ticket = create_ticket(client, token, db)

    oversized = upload(
        client,
        token,
        ticket["id"],
        content=PNG_CONTENT[:8] + b"0" * MAX_ATTACHMENT_SIZE_BYTES,
        filename="large.png",
        content_type="image/png",
    )
    assert oversized.status_code == 413
    assert oversized.json()["error"]["code"] == "FILE_TOO_LARGE"

    unsupported = upload(
        client,
        token,
        ticket["id"],
        filename="notes.txt",
        content=PNG_CONTENT,
        content_type="text/plain",
    )
    assert unsupported.status_code == 415
    assert unsupported.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"

    mime_mismatch = upload(
        client,
        token,
        ticket["id"],
        filename="report.pdf",
        content=PNG_CONTENT,
        content_type="application/pdf",
    )
    assert mime_mismatch.status_code == 415

    bad_signature = upload(
        client,
        token,
        ticket["id"],
        filename="broken.png",
        content=b"not actually a png",
        content_type="image/png",
    )
    assert bad_signature.status_code == 422
    assert bad_signature.json()["error"]["code"] == "INVALID_FILE_CONTENT"

    unsafe_name = upload(
        client,
        token,
        ticket["id"],
        filename="../escape.png",
        content=PNG_CONTENT,
        content_type="image/png",
    )
    assert unsafe_name.status_code == 422

    conflicting_extensions = upload(
        client,
        token,
        ticket["id"],
        filename="report.pdf.png",
        content=PNG_CONTENT,
        content_type="image/png",
    )
    assert conflicting_extensions.status_code == 415

    assert attachment_count(db, uuid.UUID(ticket["id"])) == 0
    assert audit_count(db, "TICKET_ATTACHMENT_UPLOADED") == 0


def test_all_approved_formats_are_accepted(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    token = token_for(client, customer.email)
    ticket = create_ticket(client, token, db)

    for filename, content, content_type in (
        ("document.pdf", PDF_CONTENT, "application/pdf"),
        ("image.png", PNG_CONTENT, "image/png"),
        ("photo.jpg", JPEG_CONTENT, "image/jpeg"),
    ):
        response = upload(
            client,
            token,
            ticket["id"],
            filename=filename,
            content=content,
            content_type=content_type,
        )
        assert response.status_code == 201, response.text

    jpeg_ticket = create_ticket(client, token, db)
    jpeg_response = upload(
        client,
        token,
        jpeg_ticket["id"],
        filename="photo.jpeg",
        content=JPEG_CONTENT,
        content_type="image/jpeg",
    )
    assert jpeg_response.status_code == 201, jpeg_response.text

    listing = client.get(attachments_path(ticket["id"]), headers=bearer(token))
    assert len(listing.json()["data"]) == 3

    fourth = upload(
        client,
        token,
        ticket["id"],
        filename="one-too-many.png",
        content=PNG_CONTENT,
        content_type="image/png",
    )
    assert fourth.status_code == 409
    assert fourth.json()["error"]["code"] == "ATTACHMENT_LIMIT_REACHED"


def test_uploader_can_delete_and_audit_is_preserved(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    token = token_for(client, customer.email)
    ticket = create_ticket(client, token, db)
    uploaded = upload(client, token, ticket["id"], filename="scan.pdf")
    attachment_id = uploaded.json()["data"]["id"]

    deleted = client.delete(
        f"{attachments_path(ticket['id'])}/{attachment_id}", headers=bearer(token)
    )
    assert deleted.status_code == 200, deleted.text
    assert deleted.json()["data"]["deleted"] is True
    assert attachment_count(db, uuid.UUID(ticket["id"])) == 0
    assert audit_count(db, "TICKET_ATTACHMENT_DELETED") == 1

    replacement = upload(client, token, ticket["id"], filename="replacement.pdf")
    assert replacement.status_code == 201


def test_customer_cannot_access_or_delete_foreign_attachments(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    other = make_user(db, "CUSTOMER", "other@example.com")
    agent = make_user(db, "AGENT", "agent@example.com")
    token = token_for(client, customer.email)
    other_token = token_for(client, other.email)
    agent_token = token_for(client, agent.email)
    own = create_ticket(client, token, db)
    foreign = create_ticket(client, other_token, db)
    uploaded = upload(client, other_token, foreign["id"], filename="private.pdf")
    attachment_id = uploaded.json()["data"]["id"]

    assert (
        client.get(attachments_path(foreign["id"]), headers=bearer(token)).status_code
        == 404
    )
    assert upload(client, token, foreign["id"]).status_code == 404
    assert (
        client.get(
            f"{attachments_path(foreign['id'])}/{attachment_id}/download",
            headers=bearer(token),
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"{attachments_path(foreign['id'])}/{attachment_id}", headers=bearer(token)
        ).status_code
        == 404
    )

    cross_ticket = client.get(
        f"{attachments_path(own['id'])}/{attachment_id}", headers=bearer(token)
    )
    assert cross_ticket.status_code == 404

    assert upload(
        client,
        agent_token,
        foreign["id"],
        filename="agent.pdf",
        content_type="application/pdf",
    ).status_code == 403

    admin = make_user(db, "ADMIN", "admin@example.com")
    staff_upload = upload(
        client,
        token_for(client, admin.email),
        own["id"],
        filename="admin.pdf",
    )
    assert staff_upload.status_code == 201
    non_uploader_delete = client.delete(
        f"{attachments_path(own['id'])}/{staff_upload.json()['data']['id']}",
        headers=bearer(token),
    )
    assert non_uploader_delete.status_code == 403


def test_agent_attachment_access_follows_assignment(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    agent_one = make_user(db, "AGENT", "agent-one@example.com")
    agent_two = make_user(db, "AGENT", "agent-two@example.com")
    admin = make_user(db, "ADMIN", "admin@example.com")
    customer_token = token_for(client, customer.email)
    agent_one_token = token_for(client, agent_one.email)
    agent_two_token = token_for(client, agent_two.email)
    admin_token = token_for(client, admin.email)
    ticket = create_ticket(client, customer_token, db)

    unassigned_upload = upload(
        client, agent_one_token, ticket["id"], filename="queue.pdf"
    )
    assert unassigned_upload.status_code == 403

    accepted = client.post(
        f"{TICKETS}/{ticket['id']}/assignments/accept", headers=bearer(agent_one_token)
    )
    assert accepted.status_code == 201

    assigned_upload = upload(
        client, agent_one_token, ticket["id"], filename="assigned.pdf"
    )
    assert assigned_upload.status_code == 201
    attachment_id = assigned_upload.json()["data"]["id"]

    assert (
        client.get(attachments_path(ticket["id"]), headers=bearer(agent_one_token)).status_code
        == 200
    )
    assert (
        client.get(
            f"{attachments_path(ticket['id'])}/{attachment_id}/download",
            headers=bearer(agent_one_token),
        ).status_code
        == 200
    )
    assert (
        client.get(attachments_path(ticket["id"]), headers=bearer(agent_two_token)).status_code
        == 404
    )
    assert (
        client.get(
            f"{attachments_path(ticket['id'])}/{attachment_id}/download",
            headers=bearer(agent_two_token),
        ).status_code
        == 404
    )
    assert (
        client.get(attachments_path(ticket["id"]), headers=bearer(admin_token)).status_code
        == 200
    )

    reassigned = client.post(
        f"{TICKETS}/{ticket['id']}/assignments",
        json={"assigned_to": str(agent_two.id)},
        headers=bearer(admin_token),
    )
    assert reassigned.status_code == 201
    assert (
        client.get(attachments_path(ticket["id"]), headers=bearer(agent_one_token)).status_code
        == 404
    )
    assert (
        upload(client, agent_one_token, ticket["id"], filename="former-agent.pdf").status_code
        == 404
    )


def test_storage_failure_rolls_back_metadata_and_audit(
    client: TestClient, db: Session
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    token = token_for(client, customer.email)
    ticket = create_ticket(client, token, db)
    ticket_id = uuid.UUID(ticket["id"])

    class FailingStorage:
        def save(
            self,
            session: Session,
            *,
            upload: Any,
            ticket_id: uuid.UUID,
            uploaded_by: uuid.UUID,
        ) -> uuid.UUID:
            partial = attachment_repository.create(
                session,
                storage_key=upload.storage_key,
                ticket_id=ticket_id,
                uploaded_by=uploaded_by,
                original_filename=upload.original_filename,
                content_type=upload.content_type,
                file_size=upload.file_size,
                content=upload.content,
            )
            session.flush()
            raise RuntimeError("simulated storage failure")

        def retrieve(self, session: Session, *, storage_key: uuid.UUID) -> bytes | None:
            return None

        def exists(self, session: Session, *, storage_key: uuid.UUID) -> bool:
            return False

        def delete(self, session: Session, *, storage_key: uuid.UUID) -> bool:
            return False

    with pytest.raises(ApiError) as raised:
        attachment_service.upload_attachment(
            db,
            ticket_id,
            customer.id,
            "CUSTOMER",
            filename="broken.pdf",
            declared_content_type="application/pdf",
            content=PDF_CONTENT,
            storage=FailingStorage(),
        )

    assert raised.value.status_code == 500
    assert raised.value.code == "ATTACHMENT_STORAGE_ERROR"
    assert attachment_count(db, ticket_id) == 0
    assert audit_count(db, "TICKET_ATTACHMENT_UPLOADED") == 0


def test_concurrent_uploads_do_not_exceed_ticket_limit(
    client: TestClient, db: Session, db_engine: Any
) -> None:
    customer = make_user(db, "CUSTOMER", "customer@example.com")
    token = token_for(client, customer.email)
    ticket = create_ticket(client, token, db)
    ticket_id = uuid.UUID(ticket["id"])

    def worker(index: int) -> int:
        with Session(db_engine) as session:
            try:
                attachment_service.upload_attachment(
                    session,
                    ticket_id,
                    customer.id,
                    "CUSTOMER",
                    filename=f"concurrent-{index}.pdf",
                    declared_content_type="application/pdf",
                    content=PDF_CONTENT,
                )
                return 201
            except ApiError as exc:
                return exc.status_code

    with ThreadPoolExecutor(max_workers=4) as executor:
        outcomes = list(executor.map(worker, range(4)))

    assert sorted(outcomes) == [201, 201, 201, 409]
    with Session(db_engine) as session:
        assert attachment_count(session, ticket_id) == 3
