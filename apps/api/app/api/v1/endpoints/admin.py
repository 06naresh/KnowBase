"""Administrator-only dashboard, summary, and statistics endpoints."""

from fastapi import APIRouter, Depends

from app.api.deps import DbSession, require_admin, require_permission
from app.schemas.admin import (
    AdminMetricsResponse,
    AdminStatisticsResponse,
    TicketSummaryResponse,
    UserSummaryResponse,
)
from app.services import admin as admin_service

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)

require_report_view = require_permission("report.view")


@router.get("/dashboard", response_model=AdminMetricsResponse)
def dashboard(db: DbSession) -> AdminMetricsResponse:
    """Return the administrative overview metrics."""
    return AdminMetricsResponse(
        data=admin_service.build_dashboard_data(db),
        message="Administrative dashboard retrieved successfully",
    )


@router.get(
    "/statistics",
    response_model=AdminStatisticsResponse,
    dependencies=[Depends(require_report_view)],
)
def statistics(db: DbSession) -> AdminStatisticsResponse:
    """Return detailed support statistics for authorized administrators."""
    return AdminStatisticsResponse(
        data=admin_service.build_statistics_data(db),
        message="Administrative statistics retrieved successfully",
    )


@router.get("/users/summary", response_model=UserSummaryResponse)
def users_summary(db: DbSession) -> UserSummaryResponse:
    """Return account counts by lifecycle state and approved role."""
    return UserSummaryResponse(
        data=admin_service.build_user_summary_data(db),
        message="User summary retrieved successfully",
    )


@router.get("/tickets/summary", response_model=TicketSummaryResponse)
def tickets_summary(db: DbSession) -> TicketSummaryResponse:
    """Return ticket counts by status, assignment, and priority."""
    return TicketSummaryResponse(
        data=admin_service.build_ticket_summary_data(db),
        message="Ticket summary retrieved successfully",
    )
