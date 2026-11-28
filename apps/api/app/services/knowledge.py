"""Knowledge base business rules, publishing policy, and audit recording."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.core.content_sanitization import slugify
from app.core.errors import ApiError, ErrorCode
from app.models import KnowledgeArticle, KnowledgeCategory, KnowledgeTag, User
from app.repositories import knowledge as knowledge_repository
from app.schemas.knowledge import (
    ArticleData,
    ArticleSummaryData,
    AuthorBriefData,
    CategoryBriefData,
    CreateArticleRequest,
    CreateKnowledgeCategoryRequest,
    CreateTagRequest,
    TagData,
    UpdateArticleRequest,
    UpdateKnowledgeCategoryRequest,
)


def _not_found(entity: str = "Knowledge resource") -> ApiError:
    return ApiError(404, ErrorCode.RESOURCE_NOT_FOUND, f"{entity} not found")


def _unique_slug(
    source: str, max_length: int, exists: Any
) -> str:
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
) -> KnowledgeCategory | None:
    if category_id is None:
        return None
    category = knowledge_repository.get_category(db, category_id)
    if category is None or not category.is_active:
        raise ApiError(
            422,
            ErrorCode.VALIDATION_ERROR,
            "An active knowledge category is required",
        )
    return category


def _sync_tags(db: Session, article: KnowledgeArticle, names: list[str]) -> None:
    tag_ids: list[uuid.UUID] = []
    for name in names:
        tag = knowledge_repository.get_tag_by_name(db, name)
        if tag is None:
            slug = _unique_slug(
                name,
                120,
                lambda candidate: knowledge_repository.get_tag_by_slug(db, candidate)
                is not None,
            )
            tag = knowledge_repository.create_tag(db, name=name, slug=slug)
        tag_ids.append(tag.id)
    knowledge_repository.set_article_tags(db, article.id, tag_ids)


def _audit_status_action(status: str) -> str:
    if status == "PUBLISHED":
        return "KNOWLEDGE_ARTICLE_PUBLISHED"
    if status == "DRAFT":
        return "KNOWLEDGE_ARTICLE_UNPUBLISHED"
    return "KNOWLEDGE_ARTICLE_ARCHIVED"


def _publish_timestamp(status: str, current: datetime | None) -> datetime | None:
    if status == "PUBLISHED":
        return current or datetime.now(UTC)
    return None


def build_article_summary(
    db: Session, article: KnowledgeArticle
) -> ArticleSummaryData:
    """Build safe article list metadata without rich body content."""
    category = (
        db.get(KnowledgeCategory, article.category_id)
        if article.category_id is not None
        else None
    )
    return ArticleSummaryData(
        id=article.id,
        title=article.title,
        slug=article.slug,
        summary=article.summary,
        status=article.status,
        is_featured=article.is_featured,
        view_count=article.view_count,
        published_at=article.published_at,
        created_at=article.created_at,
        updated_at=article.updated_at,
        category=(
            CategoryBriefData(id=category.id, name=category.name, slug=category.slug)
            if category is not None
            else None
        ),
        tags=[
            TagData(
                id=link.tag.id,
                name=link.tag.name,
                slug=link.tag.slug,
                created_at=link.tag.created_at,
            )
            for link in article.tags
        ],
    )


def build_article_data(db: Session, article: KnowledgeArticle) -> ArticleData:
    """Build full safe article data with related published articles."""
    author = db.get(User, article.author_id)
    if author is None:
        raise ApiError(
            500,
            ErrorCode.INTERNAL_SERVER_ERROR,
            "The article author is unavailable",
        )
    summary = build_article_summary(db, article)
    related = knowledge_repository.related_articles(db, article)
    return ArticleData(
        **summary.model_dump(),
        content=article.content,
        author=AuthorBriefData(
            id=author.id, first_name=author.first_name, last_name=author.last_name
        ),
        related_articles=[build_article_summary(db, item) for item in related],
    )


def list_public_categories(db: Session) -> list[KnowledgeCategory]:
    """Return only active knowledge categories for public display."""
    return knowledge_repository.list_categories(db, active_only=True)


def list_public_articles(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
    category_id: uuid.UUID | None,
    tag: str | None,
    featured: bool | None,
) -> tuple[list[KnowledgeArticle], int]:
    """Return published articles with backend-enforced public visibility."""
    return knowledge_repository.list_articles(
        db,
        page=page,
        page_size=page_size,
        search=search,
        category_id=category_id,
        tag=tag,
        featured=featured,
        published_only=True,
    )


def get_public_article(db: Session, slug: str) -> KnowledgeArticle:
    """Return a published article by slug or hide all other statuses."""
    article = knowledge_repository.get_article_by_slug(db, slug)
    if article is None or article.status != "PUBLISHED":
        raise _not_found("Published article")
    return article


def create_category(
    db: Session, actor_id: uuid.UUID, request: CreateKnowledgeCategoryRequest
) -> KnowledgeCategory:
    slug = _unique_slug(
        request.name,
        180,
        lambda candidate: knowledge_repository.get_category_by_slug(db, candidate)
        is not None,
    )
    category = knowledge_repository.create_category(
        db,
        name=request.name,
        slug=slug,
        description=request.description,
        is_active=request.is_active,
    )
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action="KNOWLEDGE_CATEGORY_CREATED",
        entity_type="KNOWLEDGE_CATEGORY",
        entity_id=category.id,
        details={"name": category.name, "slug": category.slug},
    )
    db.commit()
    return db.get(KnowledgeCategory, category.id) or category


def update_category(
    db: Session,
    category_id: uuid.UUID,
    actor_id: uuid.UUID,
    request: UpdateKnowledgeCategoryRequest,
) -> KnowledgeCategory:
    category = knowledge_repository.get_category(db, category_id)
    if category is None:
        raise _not_found("Knowledge category")
    provided = request.model_fields_set
    if "name" in provided:
        category.name = request.name or category.name
    if "description" in provided:
        category.description = request.description
    if "is_active" in provided and request.is_active is not None:
        category.is_active = request.is_active
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action="KNOWLEDGE_CATEGORY_UPDATED",
        entity_type="KNOWLEDGE_CATEGORY",
        entity_id=category.id,
        details={"slug": category.slug, "fields": sorted(provided)},
    )
    db.commit()
    return db.get(KnowledgeCategory, category.id) or category


def deactivate_category(
    db: Session, category_id: uuid.UUID, actor_id: uuid.UUID
) -> KnowledgeCategory:
    """Deactivate rather than delete a category that may be referenced."""
    category = knowledge_repository.get_category(db, category_id)
    if category is None:
        raise _not_found("Knowledge category")
    category.is_active = False
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action="KNOWLEDGE_CATEGORY_DEACTIVATED",
        entity_type="KNOWLEDGE_CATEGORY",
        entity_id=category.id,
        details={"slug": category.slug},
    )
    db.commit()
    return db.get(KnowledgeCategory, category.id) or category


def list_tags(db: Session) -> list[KnowledgeTag]:
    return knowledge_repository.list_tags(db)


def create_tag(
    db: Session, actor_id: uuid.UUID, request: CreateTagRequest
) -> KnowledgeTag:
    existing = knowledge_repository.get_tag_by_name(db, request.name)
    if existing is not None:
        raise ApiError(
            409, ErrorCode.RESOURCE_CONFLICT, "That tag already exists"
        )
    slug = _unique_slug(
        request.name,
        120,
        lambda candidate: knowledge_repository.get_tag_by_slug(db, candidate)
        is not None,
    )
    tag = knowledge_repository.create_tag(db, name=request.name, slug=slug)
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action="KNOWLEDGE_TAG_CREATED",
        entity_type="KNOWLEDGE_TAG",
        entity_id=tag.id,
        details={"name": tag.name, "slug": tag.slug},
    )
    db.commit()
    return db.get(KnowledgeTag, tag.id) or tag


def delete_tag(db: Session, tag_id: uuid.UUID, actor_id: uuid.UUID) -> uuid.UUID:
    tag = knowledge_repository.get_tag(db, tag_id)
    if tag is None:
        raise _not_found("Knowledge tag")
    if knowledge_repository.tag_has_articles(db, tag.id):
        raise ApiError(
            409,
            ErrorCode.RESOURCE_CONFLICT,
            "A tag assigned to articles cannot be deleted",
        )
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action="KNOWLEDGE_TAG_DELETED",
        entity_type="KNOWLEDGE_TAG",
        entity_id=tag.id,
        details={"name": tag.name, "slug": tag.slug},
    )
    knowledge_repository.delete_tag(db, tag)
    db.commit()
    return tag_id


def create_article(
    db: Session, actor_id: uuid.UUID, request: CreateArticleRequest
) -> KnowledgeArticle:
    category = _resolve_category(db, request.category_id)
    slug = _unique_slug(
        request.title,
        280,
        lambda candidate: knowledge_repository.get_article_by_slug(db, candidate)
        is not None,
    )
    published_at = (
        _publish_timestamp(request.status, None) if request.status == "PUBLISHED" else None
    )
    article = knowledge_repository.create_article(
        db,
        author_id=actor_id,
        title=request.title,
        slug=slug,
        summary=request.summary,
        content=request.content,
        status=request.status,
        category_id=category.id if category else None,
        is_featured=request.is_featured,
        published_at=published_at,
    )
    _sync_tags(db, article, request.tags)
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action="KNOWLEDGE_ARTICLE_CREATED",
        entity_type="KNOWLEDGE_ARTICLE",
        entity_id=article.id,
        details={"title": article.title, "slug": article.slug, "status": article.status},
    )
    db.commit()
    return knowledge_repository.get_article(db, article.id) or article


def update_article(
    db: Session,
    article_id: uuid.UUID,
    actor_id: uuid.UUID,
    request: UpdateArticleRequest,
) -> KnowledgeArticle:
    article = knowledge_repository.get_article(db, article_id)
    if article is None:
        raise _not_found("Knowledge article")
    provided = request.model_fields_set
    old_status = article.status

    if "title" in provided and request.title is not None:
        article.title = request.title
    if "summary" in provided:
        article.summary = request.summary
    if "content" in provided and request.content is not None:
        article.content = request.content
    if "category_id" in provided:
        category = _resolve_category(db, request.category_id)
        article.category_id = category.id if category else None
    if "is_featured" in provided and request.is_featured is not None:
        article.is_featured = request.is_featured
    if "status" in provided and request.status is not None:
        article.status = request.status
        article.published_at = _publish_timestamp(request.status, article.published_at)
    if "tags" in provided and request.tags is not None:
        _sync_tags(db, article, request.tags)

    if (
        "status" in provided
        and request.status is not None
        and request.status != old_status
    ):
        action = _audit_status_action(request.status)
    else:
        action = "KNOWLEDGE_ARTICLE_UPDATED"
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action=action,
        entity_type="KNOWLEDGE_ARTICLE",
        entity_id=article.id,
        details={
            "slug": article.slug,
            "old_status": old_status,
            "new_status": article.status,
            "fields": sorted(provided),
        },
    )
    db.commit()
    return knowledge_repository.get_article(db, article.id) or article


def set_article_status(
    db: Session,
    article_id: uuid.UUID,
    actor_id: uuid.UUID,
    status: str,
    action: str,
) -> KnowledgeArticle:
    article = knowledge_repository.get_article(db, article_id)
    if article is None:
        raise _not_found("Knowledge article")
    old_status = article.status
    article.status = status
    article.published_at = _publish_timestamp(status, article.published_at)
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action=action,
        entity_type="KNOWLEDGE_ARTICLE",
        entity_id=article.id,
        details={
            "slug": article.slug,
            "old_status": old_status,
            "new_status": status,
        },
    )
    db.commit()
    return knowledge_repository.get_article(db, article.id) or article


def publish_article(
    db: Session, article_id: uuid.UUID, actor_id: uuid.UUID
) -> KnowledgeArticle:
    return set_article_status(
        db,
        article_id,
        actor_id,
        "PUBLISHED",
        "KNOWLEDGE_ARTICLE_PUBLISHED",
    )


def archive_article(
    db: Session, article_id: uuid.UUID, actor_id: uuid.UUID
) -> KnowledgeArticle:
    return set_article_status(
        db,
        article_id,
        actor_id,
        "ARCHIVED",
        "KNOWLEDGE_ARTICLE_ARCHIVED",
    )


def delete_article(
    db: Session, article_id: uuid.UUID, actor_id: uuid.UUID
) -> uuid.UUID:
    article = knowledge_repository.get_article(db, article_id)
    if article is None:
        raise _not_found("Knowledge article")
    knowledge_repository.record_knowledge_audit(
        db,
        actor_id=actor_id,
        action="KNOWLEDGE_ARTICLE_DELETED",
        entity_type="KNOWLEDGE_ARTICLE",
        entity_id=article.id,
        details={
            "title": article.title,
            "slug": article.slug,
            "status": article.status,
        },
    )
    knowledge_repository.delete_article(db, article)
    db.commit()
    return article_id
