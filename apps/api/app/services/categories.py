"""Administrative ticket-category management business rules."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.content_sanitization import slugify
from app.core.errors import ApiError, ErrorCode
from app.models import AuditLog, TicketCategory
from app.schemas.category import (
    CreateTicketCategoryRequest,
    TicketCategoryDetailData,
    UpdateTicketCategoryRequest,
)


def _not_found() -> ApiError:
    return ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, "Ticket category not found")


def _conflict() -> ApiError:
    return ApiError(
        409,
        ErrorCode.RESOURCE_CONFLICT,
        "A ticket category with that name or slug already exists",
    )


def _slug_for(name: str) -> str:
    return slugify(name, 180)


def build_data(category: TicketCategory) -> TicketCategoryDetailData:
    """Build the administrative representation with a safe derived slug."""
    return TicketCategoryDetailData(
        id=category.id,
        name=category.name,
        slug=_slug_for(category.name),
        description=category.description,
        is_active=category.is_active,
        created_at=category.created_at,
        updated_at=category.updated_at,
    )


def _record_audit(
    db: Session,
    *,
    actor_id: uuid.UUID,
    action: str,
    category_id: uuid.UUID,
    details: dict[str, Any] | None = None,
) -> None:
    """Append a category audit event using the existing audit conventions."""
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            entity_type="TICKET_CATEGORY",
            entity_id=category_id,
            details={"category_id": str(category_id), **(details or {})},
            created_at=datetime.now(UTC),
        )
    )


def get_category(db: Session, category_id: uuid.UUID) -> TicketCategory:
    """Return any category, including inactive ones, for authorized readers."""
    category = db.get(TicketCategory, category_id)
    if category is None:
        raise _not_found()
    return category


def _ensure_unique_name(db: Session, name: str, *, exclude_id: uuid.UUID | None) -> None:
    statement = select(TicketCategory.id).where(TicketCategory.name == name)
    if exclude_id is not None:
        statement = statement.where(TicketCategory.id != exclude_id)
    if db.scalar(statement) is not None:
        raise _conflict()


def _ensure_unique_slug(db: Session, name: str, *, exclude_id: uuid.UUID | None) -> None:
    """Keep derived slugs unique without a schema migration.

    The approved ticket-category schema stores a unique name but no slug column.
    Deriving a stable slug from that name therefore requires checking other
    categories so distinct names cannot resolve to the same public identifier.
    """
    candidate = _slug_for(name)
    statement = select(TicketCategory.id, TicketCategory.name)
    if exclude_id is not None:
        statement = statement.where(TicketCategory.id != exclude_id)
    if any(_slug_for(existing_name) == candidate for _, existing_name in db.execute(statement)):
        raise _conflict()


def create_category(
    db: Session, actor_id: uuid.UUID, request: CreateTicketCategoryRequest
) -> TicketCategory:
    """Create a category with an allowlisted name and an audit record."""
    _ensure_unique_name(db, request.name, exclude_id=None)
    _ensure_unique_slug(db, request.name, exclude_id=None)
    category = TicketCategory(
        name=request.name,
        description=request.description,
        is_active=request.is_active,
    )
    db.add(category)
    db.flush()
    _record_audit(
        db,
        actor_id=actor_id,
        action="TICKET_CATEGORY_CREATED",
        category_id=category.id,
        details={"name": request.name, "is_active": request.is_active},
    )
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise _conflict() from exc
    db.refresh(category)
    return category


def update_category(
    db: Session,
    category_id: uuid.UUID,
    actor_id: uuid.UUID,
    request: UpdateTicketCategoryRequest,
) -> TicketCategory:
    """Update allowlisted fields only; the unique name stays enforced."""
    category = get_category(db, category_id)
    provided = request.model_fields_set
    if "name" in provided and request.name is not None and request.name != category.name:
        _ensure_unique_name(db, request.name, exclude_id=category_id)
        _ensure_unique_slug(db, request.name, exclude_id=category_id)
        category.name = request.name
    if "description" in provided:
        category.description = request.description
    if "is_active" in provided and request.is_active is not None:
        category.is_active = request.is_active
    _record_audit(
        db,
        actor_id=actor_id,
        action="TICKET_CATEGORY_UPDATED",
        category_id=category.id,
        details={"fields": sorted(provided)},
    )
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise _conflict() from exc
    db.refresh(category)
    return category


def deactivate_category(
    db: Session, category_id: uuid.UUID, actor_id: uuid.UUID
) -> TicketCategory:
    """Deactivate instead of deleting so existing ticket references survive."""
    category = get_category(db, category_id)
    if category.is_active:
        category.is_active = False
        _record_audit(
            db,
            actor_id=actor_id,
            action="TICKET_CATEGORY_DEACTIVATED",
            category_id=category.id,
            details={"name": category.name},
        )
        db.commit()
        db.refresh(category)
    return category
