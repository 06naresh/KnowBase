"""Authenticated ticket-category lookup and administrative category management."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.api.deps import CurrentAuth, DbSession, require_admin, require_role
from app.schemas.category import (
    CreateTicketCategoryRequest,
    TicketCategoryDetailResponse,
    UpdateTicketCategoryRequest,
)
from app.schemas.ticket import TicketCategoryListResponse
from app.services import categories as category_service
from app.services import tickets as ticket_service

router = APIRouter(
    prefix="/categories",
    tags=["categories"],
    dependencies=[Depends(require_role("CUSTOMER", "AGENT", "ADMIN"))],
)

AdminAuth = Annotated[CurrentAuth, Depends(require_admin)]


@router.get("", response_model=TicketCategoryListResponse)
def list_categories(db: DbSession) -> TicketCategoryListResponse:
    """Return active ticket categories for authenticated ticket creation."""
    return TicketCategoryListResponse(
        data=ticket_service.list_active_categories(db),
        message="Ticket categories retrieved successfully",
    )


@router.post(
    "",
    response_model=TicketCategoryDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_category(
    request: CreateTicketCategoryRequest, db: DbSession, auth: AdminAuth
) -> TicketCategoryDetailResponse:
    """Create a ticket category as an administrator."""
    category = category_service.create_category(db, auth.user.id, request)
    return TicketCategoryDetailResponse(
        data=category_service.build_data(category),
        message="Ticket category created successfully",
    )


@router.get("/{category_id}", response_model=TicketCategoryDetailResponse)
def get_category(category_id: uuid.UUID, db: DbSession) -> TicketCategoryDetailResponse:
    """Return category metadata for any authenticated ticket participant."""
    category = category_service.get_category(db, category_id)
    return TicketCategoryDetailResponse(
        data=category_service.build_data(category),
        message="Ticket category retrieved successfully",
    )


@router.patch("/{category_id}", response_model=TicketCategoryDetailResponse)
def update_category(
    category_id: uuid.UUID,
    request: UpdateTicketCategoryRequest,
    db: DbSession,
    auth: AdminAuth,
) -> TicketCategoryDetailResponse:
    """Update allowlisted ticket-category fields as an administrator."""
    category = category_service.update_category(db, category_id, auth.user.id, request)
    return TicketCategoryDetailResponse(
        data=category_service.build_data(category),
        message="Ticket category updated successfully",
    )


@router.delete("/{category_id}", response_model=TicketCategoryDetailResponse)
def deactivate_category(
    category_id: uuid.UUID, db: DbSession, auth: AdminAuth
) -> TicketCategoryDetailResponse:
    """Deactivate a category so existing ticket references remain valid."""
    category = category_service.deactivate_category(db, category_id, auth.user.id)
    return TicketCategoryDetailResponse(
        data=category_service.build_data(category),
        message="Ticket category deactivated successfully",
    )
