"""Response schemas for administrative summaries and reporting APIs."""

import uuid

from pydantic import BaseModel


class TicketMetricsData(BaseModel):
    """Ticket counts shared by dashboards, summaries, and ticket reports."""

    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    waiting_for_customer_tickets: int
    resolved_tickets: int
    closed_tickets: int
    unassigned_tickets: int
    high_priority_tickets: int


class AdminMetricsData(TicketMetricsData):
    """Administrative overview metrics."""

    total_users: int
    active_users: int
    published_articles: int
    published_faqs: int


class AdminMetricsResponse(BaseModel):
    """Envelope for the admin dashboard and ticket report."""

    data: AdminMetricsData
    message: str


class TicketSummaryResponse(BaseModel):
    """Envelope for the administrative ticket summary."""

    data: TicketMetricsData
    message: str


class UserSummaryData(BaseModel):
    """Aggregated account counts by lifecycle state and approved role."""

    total_users: int
    active_users: int
    inactive_users: int
    deleted_users: int
    users_by_role: dict[str, int]


class UserSummaryResponse(BaseModel):
    """Envelope for the administrative user summary."""

    data: UserSummaryData
    message: str


class TicketCategoryCountData(BaseModel):
    """Ticket count for one ticket category."""

    category_id: uuid.UUID
    name: str
    count: int


class AgentWorkloadData(BaseModel):
    """Active assignment count for one agent."""

    agent_id: uuid.UUID
    name: str
    assigned_count: int


class AdminStatisticsData(BaseModel):
    """Detailed support statistics shown on the admin dashboard."""

    tickets_by_status: dict[str, int]
    tickets_by_priority: dict[str, int]
    tickets_by_category: list[TicketCategoryCountData]
    agent_workload: list[AgentWorkloadData]
    average_resolution_hours: float | None


class AdminStatisticsResponse(BaseModel):
    """Envelope for administrative statistics."""

    data: AdminStatisticsData
    message: str


class AgentReportEntryData(BaseModel):
    """Assignment and resolution counts for one agent."""

    agent_id: uuid.UUID
    name: str
    assigned_count: int
    resolved_count: int


class AgentReportData(BaseModel):
    """Agent report payload."""

    agents: list[AgentReportEntryData]


class AgentReportResponse(BaseModel):
    """Envelope for the agent report."""

    data: AgentReportData
    message: str


class CategoryReportEntryData(BaseModel):
    """Ticket count for one category report row."""

    category_id: uuid.UUID
    name: str
    ticket_count: int


class CategoryReportData(BaseModel):
    """Category report payload."""

    categories: list[CategoryReportEntryData]


class CategoryReportResponse(BaseModel):
    """Envelope for the category report."""

    data: CategoryReportData
    message: str
