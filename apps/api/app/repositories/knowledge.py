"""Database access for knowledge categories, tags, articles, and audits."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import delete, distinct, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import ArticleTag, AuditLog, KnowledgeArticle, KnowledgeCategory, KnowledgeTag


def _article_query() -> Any:
    return select(KnowledgeArticle).options(
        selectinload(KnowledgeArticle.tags).selectinload(ArticleTag.tag)
    )


def _apply_article_filters(
    statement: Any,
    *,
    published_only: bool,
    search: str | None,
    category_id: uuid.UUID | None,
    tag: str | None,
    featured: bool | None,
) -> Any:
    if published_only:
        statement = statement.where(KnowledgeArticle.status == "PUBLISHED")
    if search:
        pattern = f"%{search}%"
        statement = statement.where(
            or_(
                KnowledgeArticle.title.ilike(pattern),
                KnowledgeArticle.summary.ilike(pattern),
                KnowledgeArticle.content.ilike(pattern),
            )
        )
    if category_id is not None:
        statement = statement.where(KnowledgeArticle.category_id == category_id)
    if tag:
        pattern = f"%{tag}%"
        statement = (
            statement.join(
                ArticleTag, ArticleTag.article_id == KnowledgeArticle.id
            )
            .join(KnowledgeTag, KnowledgeTag.id == ArticleTag.tag_id)
            .where(or_(KnowledgeTag.slug == tag, KnowledgeTag.name.ilike(pattern)))
        )
    if featured is not None:
        statement = statement.where(KnowledgeArticle.is_featured.is_(featured))
    return statement


def list_categories(
    db: Session, *, active_only: bool = True
) -> list[KnowledgeCategory]:
    statement = select(KnowledgeCategory)
    if active_only:
        statement = statement.where(KnowledgeCategory.is_active.is_(True))
    return list(
        db.scalars(
            statement.order_by(KnowledgeCategory.name, KnowledgeCategory.id)
        ).all()
    )


def get_category(db: Session, category_id: uuid.UUID) -> KnowledgeCategory | None:
    return db.get(KnowledgeCategory, category_id)


def get_category_by_slug(db: Session, slug: str) -> KnowledgeCategory | None:
    return db.scalar(select(KnowledgeCategory).where(KnowledgeCategory.slug == slug))


def category_has_articles(db: Session, category_id: uuid.UUID) -> bool:
    count = db.scalar(
        select(func.count())
        .select_from(KnowledgeArticle)
        .where(KnowledgeArticle.category_id == category_id)
    )
    return int(count or 0) > 0


def create_category(
    db: Session,
    *,
    name: str,
    slug: str,
    description: str | None,
    is_active: bool,
) -> KnowledgeCategory:
    category = KnowledgeCategory(
        name=name, slug=slug, description=description, is_active=is_active
    )
    db.add(category)
    db.flush()
    return category


def delete_category(db: Session, category: KnowledgeCategory) -> None:
    db.delete(category)
    db.flush()


def list_tags(db: Session) -> list[KnowledgeTag]:
    return list(db.scalars(select(KnowledgeTag).order_by(KnowledgeTag.name)).all())


def get_tag(db: Session, tag_id: uuid.UUID) -> KnowledgeTag | None:
    return db.get(KnowledgeTag, tag_id)


def get_tag_by_name(db: Session, name: str) -> KnowledgeTag | None:
    return db.scalar(select(KnowledgeTag).where(KnowledgeTag.name == name))


def get_tag_by_slug(db: Session, slug: str) -> KnowledgeTag | None:
    return db.scalar(select(KnowledgeTag).where(KnowledgeTag.slug == slug))


def create_tag(db: Session, *, name: str, slug: str) -> KnowledgeTag:
    tag = KnowledgeTag(name=name, slug=slug)
    db.add(tag)
    db.flush()
    return tag


def tag_has_articles(db: Session, tag_id: uuid.UUID) -> bool:
    count = db.scalar(
        select(func.count())
        .select_from(ArticleTag)
        .where(ArticleTag.tag_id == tag_id)
    )
    return int(count or 0) > 0


def delete_tag(db: Session, tag: KnowledgeTag) -> None:
    db.execute(delete(ArticleTag).where(ArticleTag.tag_id == tag.id))
    db.delete(tag)
    db.flush()


def get_article(db: Session, article_id: uuid.UUID) -> KnowledgeArticle | None:
    return db.scalar(_article_query().where(KnowledgeArticle.id == article_id))


def get_article_by_slug(db: Session, slug: str) -> KnowledgeArticle | None:
    return db.scalar(_article_query().where(KnowledgeArticle.slug == slug))


def list_articles(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
    category_id: uuid.UUID | None,
    tag: str | None,
    featured: bool | None,
    published_only: bool = True,
) -> tuple[list[KnowledgeArticle], int]:
    filters = {
        "published_only": published_only,
        "search": search,
        "category_id": category_id,
        "tag": tag,
        "featured": featured,
    }
    count_statement = _apply_article_filters(
        select(func.count(distinct(KnowledgeArticle.id))).select_from(
            KnowledgeArticle
        ),
        **filters,
    )
    total = int(db.scalar(count_statement) or 0)

    statement = _apply_article_filters(_article_query(), **filters)
    articles = list(
        db.scalars(
            statement.order_by(
                KnowledgeArticle.published_at.desc(),
                KnowledgeArticle.created_at.desc(),
                KnowledgeArticle.id,
            )
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return articles, total


def create_article(
    db: Session,
    *,
    author_id: uuid.UUID,
    title: str,
    slug: str,
    summary: str | None,
    content: str,
    status: str,
    category_id: uuid.UUID | None,
    is_featured: bool,
    published_at: datetime | None,
) -> KnowledgeArticle:
    article = KnowledgeArticle(
        author_id=author_id,
        title=title,
        slug=slug,
        summary=summary,
        content=content,
        status=status,
        category_id=category_id,
        is_featured=is_featured,
        published_at=published_at,
        view_count=0,
    )
    db.add(article)
    db.flush()
    return article


def set_article_tags(
    db: Session, article_id: uuid.UUID, tag_ids: list[uuid.UUID]
) -> None:
    db.execute(delete(ArticleTag).where(ArticleTag.article_id == article_id))
    for tag_id in tag_ids:
        db.add(ArticleTag(article_id=article_id, tag_id=tag_id))
    db.flush()


def related_articles(
    db: Session, article: KnowledgeArticle, *, limit: int = 5
) -> list[KnowledgeArticle]:
    conditions = []
    if article.category_id is not None:
        conditions.append(KnowledgeArticle.category_id == article.category_id)
    tag_ids = [link.tag_id for link in article.tags]
    if tag_ids:
        conditions.append(
            KnowledgeArticle.id.in_(
                select(ArticleTag.article_id).where(ArticleTag.tag_id.in_(tag_ids))
            )
        )
    if not conditions:
        return []
    return list(
        db.scalars(
            _article_query()
            .where(
                KnowledgeArticle.status == "PUBLISHED",
                KnowledgeArticle.id != article.id,
                or_(*conditions),
            )
            .order_by(
                KnowledgeArticle.published_at.desc(),
                KnowledgeArticle.created_at.desc(),
                KnowledgeArticle.id,
            )
            .limit(limit)
        ).all()
    )


def delete_article(db: Session, article: KnowledgeArticle) -> None:
    db.delete(article)
    db.flush()


def record_knowledge_audit(
    db: Session,
    *,
    actor_id: uuid.UUID,
    action: str,
    entity_type: str,
    entity_id: uuid.UUID,
    details: dict[str, Any] | None = None,
) -> None:
    """Append a safe knowledge-management audit event."""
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
