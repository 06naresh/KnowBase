"""FAQ business rules, publication policy, and audit recording."""

import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.core.content_sanitization import slugify
from app.core.errors import ApiError, ErrorCode
from app.models import Faq, FaqCategory
from app.repositories import faq as faq_repository
from app.schemas.faq import (
    CreateFaqCategoryRequest,
    CreateFaqRequest,
    FaqCategoryBriefData,
    FaqData,
    UpdateFaqCategoryRequest,
    UpdateFaqRequest,
)


def _not_found(entity: str = "FAQ resource") -> ApiError:
    return ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, f"{entity} not found")


def _unique_slug(source: str, max_length: int, exists: Any) -> str:
    base = slugify(source, max_length)
    candidate = base
    suffix = 2
    while exists(candidate):
        tail = f"-{suffix}"
        candidate = f"{base[: max_length - len(tail)].rstrip('-')}{tail}"
        suffix += 1
    return candidate


def _resolve_category(
    db: Session, category_id: uuid.UUID | None
) -> FaqCategory | None:
    if category_id is None:
        return None
    category = faq_repository.get_category(db, category_id)
    if category is None or not category.is_active:
        raise ApiError(
            422,
            ErrorCode.VALIDATION_ERROR,
            "An active FAQ category is required",
        )
    return category


def build_faq_data(db: Session, faq: Faq) -> FaqData:
    """Build safe FAQ data with minimal category metadata."""
    category = (
        db.get(FaqCategory, faq.category_id)
        if faq.category_id is not None
        else None
    )
    return FaqData(
        id=faq.id,
        question=faq.question,
        answer=faq.answer,
        category=(
            FaqCategoryBriefData(
                id=category.id, name=category.name, slug=category.slug
            )
            if category is not None
            else None
        ),
        display_order=faq.display_order,
        is_published=faq.is_published,
        created_at=faq.created_at,
        updated_at=faq.updated_at,
    )


def list_public_categories(db: Session) -> list[FaqCategory]:
    return faq_repository.list_categories(db, active_only=True)


def list_public_faqs(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
    category_id: uuid.UUID | None,
) -> tuple[list[Faq], int]:
    """Return only published FAQs for anonymous/public callers."""
    return faq_repository.list_faqs(
        db,
        page=page,
        page_size=page_size,
        search=search,
        category_id=category_id,
        published_only=True,
    )


def get_public_faq(db: Session, faq_id: uuid.UUID) -> Faq:
    faq = faq_repository.get_faq(db, faq_id)
    if faq is None or not faq.is_published:
        raise _not_found("Published FAQ")
    return faq


def create_category(
    db: Session, actor_id: uuid.UUID, request: CreateFaqCategoryRequest
) -> FaqCategory:
    slug = _unique_slug(
        request.name,
        180,
        lambda candidate: faq_repository.get_category_by_slug(db, candidate)
        is not None,
    )
    category = faq_repository.create_category(
        db,
        name=request.name,
        slug=slug,
        description=request.description,
        is_active=request.is_active,
    )
    faq_repository.record_faq_audit(
        db,
        actor_id=actor_id,
        action="FAQ_CATEGORY_CREATED",
        entity_type="FAQ_CATEGORY",
        entity_id=category.id,
        details={"name": category.name, "slug": category.slug},
    )
    db.commit()
    return db.get(FaqCategory, category.id) or category


def update_category(
    db: Session,
    category_id: uuid.UUID,
    actor_id: uuid.UUID,
    request: UpdateFaqCategoryRequest,
) -> FaqCategory:
    category = faq_repository.get_category(db, category_id)
    if category is None:
        raise _not_found("FAQ category")
    provided = request.model_fields_set
    if "name" in provided and request.name is not None:
        category.name = request.name
    if "description" in provided:
        category.description = request.description
    if "is_active" in provided and request.is_active is not None:
        category.is_active = request.is_active
    faq_repository.record_faq_audit(
        db,
        actor_id=actor_id,
        action="FAQ_CATEGORY_UPDATED",
        entity_type="FAQ_CATEGORY",
        entity_id=category.id,
        details={"slug": category.slug, "fields": sorted(provided)},
    )
    db.commit()
    return db.get(FaqCategory, category.id) or category


def deactivate_category(
    db: Session, category_id: uuid.UUID, actor_id: uuid.UUID
) -> FaqCategory:
    category = faq_repository.get_category(db, category_id)
    if category is None:
        raise _not_found("FAQ category")
    category.is_active = False
    faq_repository.record_faq_audit(
        db,
        actor_id=actor_id,
        action="FAQ_CATEGORY_DEACTIVATED",
        entity_type="FAQ_CATEGORY",
        entity_id=category.id,
        details={"slug": category.slug},
    )
    db.commit()
    return db.get(FaqCategory, category.id) or category


def create_faq(
    db: Session, actor_id: uuid.UUID, request: CreateFaqRequest
) -> Faq:
    category = _resolve_category(db, request.category_id)
    faq = faq_repository.create_faq(
        db,
        question=request.question,
        answer=request.answer,
        category_id=category.id if category else None,
        display_order=request.display_order,
        is_published=request.is_published,
    )
    action = "FAQ_PUBLISHED" if faq.is_published else "FAQ_CREATED"
    faq_repository.record_faq_audit(
        db,
        actor_id=actor_id,
        action=action,
        entity_type="FAQ",
        entity_id=faq.id,
        details={
            "question": faq.question,
            "is_published": faq.is_published,
            "display_order": faq.display_order,
        },
    )
    db.commit()
    return db.get(Faq, faq.id) or faq


def update_faq(
    db: Session, faq_id: uuid.UUID, actor_id: uuid.UUID, request: UpdateFaqRequest
) -> Faq:
    faq = faq_repository.get_faq(db, faq_id)
    if faq is None:
        raise _not_found("FAQ")
    provided = request.model_fields_set
    old_published = faq.is_published

    if "question" in provided and request.question is not None:
        faq.question = request.question
    if "answer" in provided and request.answer is not None:
        faq.answer = request.answer
    if "category_id" in provided:
        category = _resolve_category(db, request.category_id)
        faq.category_id = category.id if category else None
    if "display_order" in provided and request.display_order is not None:
        faq.display_order = request.display_order
    if "is_published" in provided and request.is_published is not None:
        faq.is_published = request.is_published

    if (
        "is_published" in provided
        and request.is_published is not None
        and request.is_published != old_published
    ):
        action = "FAQ_PUBLISHED" if faq.is_published else "FAQ_UNPUBLISHED"
    else:
        action = "FAQ_UPDATED"
    faq_repository.record_faq_audit(
        db,
        actor_id=actor_id,
        action=action,
        entity_type="FAQ",
        entity_id=faq.id,
        details={
            "question": faq.question,
            "old_is_published": old_published,
            "new_is_published": faq.is_published,
            "fields": sorted(provided),
        },
    )
    db.commit()
    return db.get(Faq, faq.id) or faq


def delete_faq(db: Session, faq_id: uuid.UUID, actor_id: uuid.UUID) -> uuid.UUID:
    faq = faq_repository.get_faq(db, faq_id)
    if faq is None:
        raise _not_found("FAQ")
    faq_repository.record_faq_audit(
        db,
        actor_id=actor_id,
        action="FAQ_DELETED",
        entity_type="FAQ",
        entity_id=faq.id,
        details={
            "question": faq.question,
            "is_published": faq.is_published,
        },
    )
    faq_repository.delete_faq(db, faq)
    db.commit()
    return faq_id
