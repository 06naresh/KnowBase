"""Schema for the service health response."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Minimal status payload used by deployment health checks."""

    status: str
    service: str
    environment: str
