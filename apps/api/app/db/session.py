"""SQLAlchemy 2.x engine and request-scoped session factory."""

from collections.abc import Generator

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import get_settings


def create_db_engine(database_url: str, *, environment: str) -> Engine:
    """Create an engine appropriate for local or serverless execution."""
    if environment == "production":
        # Neon's pooled endpoint owns connection reuse. Function instances are
        # short-lived, so a per-instance SQLAlchemy pool would not be shared.
        return create_engine(database_url, poolclass=NullPool, future=True)
    return create_engine(database_url, pool_pre_ping=True, future=True)


settings = get_settings()
engine = create_db_engine(settings.database_url, environment=settings.environment)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session and always close it after use."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
