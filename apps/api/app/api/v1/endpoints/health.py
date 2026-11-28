"""Public service health endpoint."""

from fastapi import APIRouter

from app.core.config import get_settings
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    """Report that the API process is running."""
    return HealthResponse(
        status="ok",
        service="knowbase-api",
        environment=get_settings().environment,
    )
