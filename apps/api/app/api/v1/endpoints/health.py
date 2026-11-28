"""Public service health and readiness endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import DbSession
from app.core.config import get_settings
from app.core.errors import ApiError, ErrorCode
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


@router.get("/ready", response_model=HealthResponse)
def get_readiness(db: DbSession) -> HealthResponse:
    """Report that the API can reach its configured database."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise ApiError(
            503,
            ErrorCode.INTERNAL_SERVER_ERROR,
            "Service is not ready",
        ) from exc

    return HealthResponse(
        status="ready",
        service="knowbase-api",
        environment=get_settings().environment,
    )
