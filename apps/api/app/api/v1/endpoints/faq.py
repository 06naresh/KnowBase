"""Public FAQ retrieval and administrative FAQ-management APIs."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status as http_status

from app.api.deps import CurrentAuth, DbSession, require_permission
from app.schemas.faq import (
    CreateFaqCategoryRequest,
    CreateFaqRequest,
    FaqCategoryData,
    FaqCategoryListResponse,
    FaqCategoryResponse,
    FaqListResponse,
    FaqResponse,
    UpdateFaqCategoryRequest,
    UpdateFaqRequest,
)
from app.schemas.knowledge import ContentDeletedResponse
from app.schemas.user import Pagination
from app.services import faq as faq_service

router = APIRouter(prefix="/faqs", tags=["faqs"])

ContentManager = Annotated[CurrentAuth, Depends(require_permission("faq.manage"))]


def _category_data(category: object) -> FaqCategoryData:
    return FaqCategoryData(
        id=category.id,
        name=category.name,
        slug=category.slug,
        description=category.description,
        is_active=category.is_active,
        created_at=category.created_at,
        updated_at=category.updated_at,
    )


@router.get("/categories", response_model=FaqCategoryListResponse)
def list_categories(db: DbSession) -> FaqCategoryListResponse:
    """Return active FAQ categories for public navigation."""
    return FaqCategoryListResponse(
        data=[_category_data(category) for category in faq_service.list_public_categories(db)],
        message="FAQ categories retrieved successfully",
    )


@router.post(
    "/categories",
    response_model=FaqCategoryResponse,
    status_code=http_status.HTTP_201_CREATED,
)
def create_category(
    request: CreateFaqCategoryRequest, db: DbSession, auth: ContentManager
) -> FaqCategoryResponse:
    """Create an FAQ category as an authorized content manager."""
    category = faq_service.create_category(db, auth.user.id, request)
    return FaqCategoryResponse(
        data=_category_data(category), message="FAQ category created successfully"
    )


@router.patch("/categories/{category_id}", response_model=FaqCategoryResponse)
def update_category(
    category_id: uuid.UUID,
    request: UpdateFaqCategoryRequest,
    db: DbSession,
    auth: ContentManager,
) -> FaqCategoryResponse:
    """Update allowlisted FAQ category fields."""
    category = faq_service.update_category(db, category_id, auth.user.id, request)
    return FaqCategoryResponse(
        data=_category_data(category), message="FAQ category updated successfully"
    )


@router.delete("/categories/{category_id}", response_model=FaqCategoryResponse)
def deactivate_category(
    category_id: uuid.UUID, db: DbSession, auth: ContentManager
) -> FaqCategoryResponse:
    """Deactivate an FAQ category without destroying referenced FAQs."""
    category = faq_service.deactivate_category(db, category_id, auth.user.id)
    return FaqCategoryResponse(
        data=_category_data(category), message="FAQ category deactivated successfully"
    )


@router.get("", response_model=FaqListResponse)
def list_faqs(
    db: DbSession,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=255),
    category_id: uuid.UUID | None = None,
) -> FaqListResponse:
    """List only published FAQs for anonymous/public callers."""
    faqs, total = faq_service.list_public_faqs(
        db,
        page=page,
        page_size=page_size,
        search=search,
        category_id=category_id,
    )
    return FaqListResponse(
        data=[faq_service.build_faq_data(db, faq) for faq in faqs],
        pagination=Pagination(
            page=page,
            page_size=page_size,
            total_items=total,
            total_pages=(total + page_size - 1) // page_size,
        ),
    )


@router.post("", response_model=FaqResponse, status_code=http_status.HTTP_201_CREATED)
def create_faq(
    request: CreateFaqRequest, db: DbSession, auth: ContentManager
) -> FaqResponse:
    """Create an FAQ with sanitized content and audited publication state."""
    faq = faq_service.create_faq(db, auth.user.id, request)
    return FaqResponse(
        data=faq_service.build_faq_data(db, faq), message="FAQ created successfully"
    )


@router.get("/{faq_id}", response_model=FaqResponse)
def get_faq(faq_id: uuid.UUID, db: DbSession) -> FaqResponse:
    """Return a published FAQ by identifier."""
    faq = faq_service.get_public_faq(db, faq_id)
    return FaqResponse(
        data=faq_service.build_faq_data(db, faq), message="FAQ retrieved successfully"
    )


@router.patch("/{faq_id}", response_model=FaqResponse)
def update_faq(
    faq_id: uuid.UUID,
    request: UpdateFaqRequest,
    db: DbSession,
    auth: ContentManager,
) -> FaqResponse:
    """Update allowlisted FAQ fields, including publication and ordering."""
    faq = faq_service.update_faq(db, faq_id, auth.user.id, request)
    return FaqResponse(
        data=faq_service.build_faq_data(db, faq), message="FAQ updated successfully"
    )


@router.delete("/{faq_id}", response_model=ContentDeletedResponse)
def delete_faq(
    faq_id: uuid.UUID, db: DbSession, auth: ContentManager
) -> ContentDeletedResponse:
    """Delete an FAQ and retain a safe audit record."""
    deleted_id = faq_service.delete_faq(db, faq_id, auth.user.id)
    return ContentDeletedResponse(
        data={"id": deleted_id}, message="FAQ deleted successfully"
    )
