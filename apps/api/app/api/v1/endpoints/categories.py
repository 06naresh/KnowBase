"""Authenticated ticket-category lookup for ticket creation."""

from fastapi import APIRouter, Depends

from app.api.deps import DbSession, require_role
from app.schemas.ticket import TicketCategoryListResponse
from app.services import tickets as ticket_service

router = APIRouter(
    prefix="/categories",
    tags=["categories"],
    dependencies=[Depends(require_role("CUSTOMER", "AGENT", "ADMIN"))],
)


@router.get("", response_model=TicketCategoryListResponse)
def list_categories(db: DbSession) -> TicketCategoryListResponse:
    """Return active ticket categories for authenticated ticket creation."""
    return TicketCategoryListResponse(
        data=ticket_service.list_active_categories(db),
        message="Ticket categories retrieved successfully",
    )
