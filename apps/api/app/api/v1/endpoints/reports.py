"""Administrator reporting endpoints requiring the report.view permission."""

from fastapi import APIRouter, Depends

from app.api.deps import DbSession, require_admin, require_permission
from app.schemas.admin import (
    AdminMetricsResponse,
    AgentReportResponse,
    CategoryReportResponse,
)
from app.services import admin as admin_service

router = APIRouter(
    prefix="/reports",
    tags=["reports"],
    dependencies=[
        Depends(require_admin),
        Depends(require_permission("report.view")),
    ],
)


@router.get("/tickets", response_model=AdminMetricsResponse)
def ticket_report(db: DbSession) -> AdminMetricsResponse:
    """Return ticket metrics using the same definitions as the dashboard."""
    return AdminMetricsResponse(
        data=admin_service.build_dashboard_data(db),
        message="Ticket report retrieved successfully",
    )


@router.get("/agents", response_model=AgentReportResponse)
def agent_report(db: DbSession) -> AgentReportResponse:
    """Return per-agent assignment and resolution counts."""
    return AgentReportResponse(
        data={"agents": admin_service.build_agent_report_data(db)},
        message="Agent report retrieved successfully",
    )


@router.get("/categories", response_model=CategoryReportResponse)
def category_report(db: DbSession) -> CategoryReportResponse:
    """Return per-category ticket counts."""
    return CategoryReportResponse(
        data={"categories": admin_service.build_category_report_data(db)},
        message="Category report retrieved successfully",
    )
