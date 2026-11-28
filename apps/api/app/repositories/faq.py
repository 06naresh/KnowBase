"""Database access for FAQ categories, FAQs, and content audits."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import AuditLog, Faq, FaqCategory


def list_categories(
    db: Session, *, active_only: bool = True
) -> list[FaqCategory]:
    statement = select(FaqCategory)
    if active_only:
        statement = statement.where(FaqCategory.is_active.is_(True))
    return list(
        db.scalars(
            statement.order_by(FaqCategory.name, FaqCategory.id)
        ).all()
    )


def get_category(db: Session, category_id: uuid.UUID) -> FaqCategory | None:
    return db.get(FaqCategory, category_id)


def get_category_by_slug(db: Session, slug: str) -> FaqCategory | None:
    return db.scalar(select(FaqCategory).where(FaqCategory.slug == slug))


def category_has_faqs(db: Session, category_id: uuid.UUID) -> bool:
    count = db.scalar(
        select(func.count())
        .select_from(Faq)
        .where(Faq.category_id == category_id)
    )
    return int(count or 0) > 0


def create_category(
    db: Session,
    *,
    name: str,
    slug: str,
    description: str | None,
    is_active: bool,
) -> FaqCategory:
    category = FaqCategory(
        name=name, slug=slug, description=description, is_active=is_active
    )
    db.add(category)
    db.flush()
    return category


def delete_category(db: Session, category: FaqCategory) -> None:
    db.delete(category)
    db.flush()


def get_faq(db: Session, faq_id: uuid.UUID) -> Faq | None:
    return db.get(Faq, faq_id)


def list_faqs(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
    category_id: uuid.UUID | None,
    published_only: bool = True,
) -> tuple[list[Faq], int]:
    statement = select(Faq)
    if published_only:
        statement = statement.where(Faq.is_published.is_(True))
    if search:
        pattern = f"%{search}%"
        statement = statement.where(
            or_(Faq.question.ilike(pattern), Faq.answer.ilike(pattern))
        )
    if category_id is not None:
        statement = statement.where(Faq.category_id == category_id)

    total = int(
        db.scalar(
            select(func.count()).select_from(statement.subquery())
        )
        or 0
    )
    faqs = list(
        db.scalars(
            statement.order_by(Faq.display_order, Faq.created_at.desc(), Faq.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return faqs, total


def create_faq(
    db: Session,
    *,
    question: str,
    answer: str,
    category_id: uuid.UUID | None,
    display_order: int,
    is_published: bool,
) -> Faq:
    faq = Faq(
        question=question,
        answer=answer,
        category_id=category_id,
        display_order=display_order,
        is_published=is_published,
    )
    db.add(faq)
    db.flush()
    return faq


def delete_faq(db: Session, faq: Faq) -> None:
    db.delete(faq)
    db.flush()


def record_faq_audit(
    db: Session,
    *,
    actor_id: uuid.UUID,
    action: str,
    entity_type: str,
    entity_id: uuid.UUID,
    details: dict[str, Any] | None = None,
) -> None:
    """Append a safe FAQ-management audit event."""
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details={"entity_id": str(entity_id), **(details or {})},
            created_at=datetime.now(UTC),
        )
    )
