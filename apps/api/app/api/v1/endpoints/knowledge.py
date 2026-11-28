"""Public knowledge-base retrieval and administrative content-management APIs."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status as http_status

from app.api.deps import CurrentAuth, DbSession, require_permission
from app.schemas.knowledge import (
    ArticleData,
    ArticleListResponse,
    ArticleResponse,
    CategoryListResponse,
    CategoryResponse,
    ContentDeletedResponse,
    CreateArticleRequest,
    CreateKnowledgeCategoryRequest,
    CreateTagRequest,
    KnowledgeCategoryData,
    TagData,
    TagListResponse,
    TagResponse,
    UpdateArticleRequest,
    UpdateKnowledgeCategoryRequest,
)
from app.schemas.user import Pagination
from app.services import knowledge as knowledge_service

router = APIRouter(prefix="/knowledge", tags=["knowledge"])

ContentManager = Annotated[
    CurrentAuth, Depends(require_permission("knowledge.manage"))
]


def _category_data(category: object) -> KnowledgeCategoryData:
    return KnowledgeCategoryData(
        id=category.id,
        name=category.name,
        slug=category.slug,
        description=category.description,
        is_active=category.is_active,
        created_at=category.created_at,
        updated_at=category.updated_at,
    )


def _tag_data(tag: object) -> TagData:
    return TagData(
        id=tag.id,
        name=tag.name,
        slug=tag.slug,
        created_at=tag.created_at,
    )


def _article_response(article: object, db: DbSession, message: str) -> ArticleResponse:
    return ArticleResponse(
        data=knowledge_service.build_article_data(db, article),
        message=message,
    )


@router.get("/articles", response_model=ArticleListResponse)
def list_articles(
    db: DbSession,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=255),
    category_id: uuid.UUID | None = None,
    tag: str | None = Query(default=None, max_length=100),
    featured: bool | None = None,
) -> ArticleListResponse:
    """List published articles with safe public metadata only."""
    articles, total = knowledge_service.list_public_articles(
        db,
        page=page,
        page_size=page_size,
        search=search,
        category_id=category_id,
        tag=tag,
        featured=featured,
    )
    return ArticleListResponse(
        data=[knowledge_service.build_article_summary(db, article) for article in articles],
        pagination=Pagination(
            page=page,
            page_size=page_size,
            total_items=total,
            total_pages=(total + page_size - 1) // page_size,
        ),
    )


@router.get("/articles/{slug}", response_model=ArticleResponse)
def get_article(slug: str, db: DbSession) -> ArticleResponse:
    """Return a published article, its tags, and related published articles."""
    article = knowledge_service.get_public_article(db, slug)
    return _article_response(article, db, "Article retrieved successfully")


@router.get("/categories", response_model=CategoryListResponse)
def list_categories(db: DbSession) -> CategoryListResponse:
    """Return active knowledge categories for public navigation."""
    return CategoryListResponse(
        data=[_category_data(category) for category in knowledge_service.list_public_categories(db)],
        message="Knowledge categories retrieved successfully",
    )


@router.post(
    "/categories",
    response_model=CategoryResponse,
    status_code=http_status.HTTP_201_CREATED,
)
def create_category(
    request: CreateKnowledgeCategoryRequest, db: DbSession, auth: ContentManager
) -> CategoryResponse:
    """Create a knowledge category as an authorized content manager."""
    category = knowledge_service.create_category(db, auth.user.id, request)
    return CategoryResponse(
        data=_category_data(category), message="Knowledge category created successfully"
    )


@router.patch("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: uuid.UUID,
    request: UpdateKnowledgeCategoryRequest,
    db: DbSession,
    auth: ContentManager,
) -> CategoryResponse:
    """Update allowlisted knowledge category fields."""
    category = knowledge_service.update_category(db, category_id, auth.user.id, request)
    return CategoryResponse(
        data=_category_data(category), message="Knowledge category updated successfully"
    )


@router.delete("/categories/{category_id}", response_model=CategoryResponse)
def deactivate_category(
    category_id: uuid.UUID, db: DbSession, auth: ContentManager
) -> CategoryResponse:
    """Deactivate a category so existing article references remain valid."""
    category = knowledge_service.deactivate_category(db, category_id, auth.user.id)
    return CategoryResponse(
        data=_category_data(category),
        message="Knowledge category deactivated successfully",
    )


@router.get("/tags", response_model=TagListResponse)
def list_tags(db: DbSession, auth: ContentManager) -> TagListResponse:
    """List reusable article tags for administrative management."""
    return TagListResponse(
        data=[_tag_data(tag) for tag in knowledge_service.list_tags(db)],
        message="Article tags retrieved successfully",
    )


@router.post(
    "/tags", response_model=TagResponse, status_code=http_status.HTTP_201_CREATED
)
def create_tag(
    request: CreateTagRequest, db: DbSession, auth: ContentManager
) -> TagResponse:
    """Create a reusable article tag."""
    tag = knowledge_service.create_tag(db, auth.user.id, request)
    return TagResponse(data=_tag_data(tag), message="Article tag created successfully")


@router.delete("/tags/{tag_id}", response_model=ContentDeletedResponse)
def delete_tag(
    tag_id: uuid.UUID, db: DbSession, auth: ContentManager
) -> ContentDeletedResponse:
    """Delete an unused tag; assigned tags remain protected."""
    deleted_id = knowledge_service.delete_tag(db, tag_id, auth.user.id)
    return ContentDeletedResponse(
        data={"id": deleted_id}, message="Article tag deleted successfully"
    )


@router.post(
    "/articles", response_model=ArticleResponse, status_code=http_status.HTTP_201_CREATED
)
def create_article(
    request: CreateArticleRequest, db: DbSession, auth: ContentManager
) -> ArticleResponse:
    """Create an article with sanitized content and an authenticated author."""
    article = knowledge_service.create_article(db, auth.user.id, request)
    return _article_response(article, db, "Article created successfully")


@router.patch("/articles/{article_id}", response_model=ArticleResponse)
def update_article(
    article_id: uuid.UUID,
    request: UpdateArticleRequest,
    db: DbSession,
    auth: ContentManager,
) -> ArticleResponse:
    """Update allowlisted article fields, including unpublishing."""
    article = knowledge_service.update_article(db, article_id, auth.user.id, request)
    return _article_response(article, db, "Article updated successfully")


@router.post("/articles/{article_id}/publish", response_model=ArticleResponse)
def publish_article(
    article_id: uuid.UUID, db: DbSession, auth: ContentManager
) -> ArticleResponse:
    """Publish an article after authorization and sanitization."""
    article = knowledge_service.publish_article(db, article_id, auth.user.id)
    return _article_response(article, db, "Article published successfully")


@router.post("/articles/{article_id}/archive", response_model=ArticleResponse)
def archive_article(
    article_id: uuid.UUID, db: DbSession, auth: ContentManager
) -> ArticleResponse:
    """Archive an article so it is no longer publicly retrievable."""
    article = knowledge_service.archive_article(db, article_id, auth.user.id)
    return _article_response(article, db, "Article archived successfully")


@router.delete("/articles/{article_id}", response_model=ContentDeletedResponse)
def delete_article(
    article_id: uuid.UUID, db: DbSession, auth: ContentManager
) -> ContentDeletedResponse:
    """Delete an article and retain a safe audit record."""
    deleted_id = knowledge_service.delete_article(db, article_id, auth.user.id)
    return ContentDeletedResponse(
        data={"id": deleted_id}, message="Article deleted successfully"
    )
