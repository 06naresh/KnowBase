"""Storage abstraction for attachment binaries with a PostgreSQL BYTEA adapter."""

import uuid
from typing import Protocol

from sqlalchemy.orm import Session

from app.core.file_validation import ValidatedUpload
from app.repositories import attachments as attachment_repository


class AttachmentStorage(Protocol):
    """Storage operations that can be implemented by BYTEA or future adapters."""

    def save(
        self,
        db: Session,
        *,
        upload: ValidatedUpload,
        ticket_id: uuid.UUID,
        uploaded_by: uuid.UUID,
    ) -> uuid.UUID:
        """Persist binary content transactionally and return its storage key."""
        ...

    def retrieve(self, db: Session, *, storage_key: uuid.UUID) -> bytes | None:
        """Return stored bytes, or None when the key is unavailable."""
        ...

    def exists(self, db: Session, *, storage_key: uuid.UUID) -> bool:
        """Report whether stored content exists for a key."""
        ...

    def delete(self, db: Session, *, storage_key: uuid.UUID) -> bool:
        """Delete stored content and report whether it existed."""
        ...


class PostgresByteaAttachmentStorage:
    """Approved MVP adapter storing attachment content in PostgreSQL BYTEA."""

    def save(
        self,
        db: Session,
        *,
        upload: ValidatedUpload,
        ticket_id: uuid.UUID,
        uploaded_by: uuid.UUID,
    ) -> uuid.UUID:
        attachment = attachment_repository.create(
            db,
            storage_key=upload.storage_key,
            ticket_id=ticket_id,
            uploaded_by=uploaded_by,
            original_filename=upload.original_filename,
            content_type=upload.content_type,
            file_size=upload.file_size,
            content=upload.content,
        )
        return attachment.id

    def retrieve(self, db: Session, *, storage_key: uuid.UUID) -> bytes | None:
        attachment = attachment_repository.get_by_storage_key(db, storage_key)
        return attachment.file_data if attachment is not None else None

    def exists(self, db: Session, *, storage_key: uuid.UUID) -> bool:
        return attachment_repository.get_by_storage_key(db, storage_key) is not None

    def delete(self, db: Session, *, storage_key: uuid.UUID) -> bool:
        attachment = attachment_repository.get_by_storage_key(
            db, storage_key, for_update=True
        )
        if attachment is None:
            return False
        attachment_repository.delete(db, attachment)
        return True


attachment_storage: AttachmentStorage = PostgresByteaAttachmentStorage()
