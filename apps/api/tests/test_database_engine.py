"""Tests for environment-specific SQLAlchemy engine selection."""

from sqlalchemy.pool import NullPool, QueuePool

from app.db.session import create_db_engine

DATABASE_URL = "postgresql+psycopg://user:password@localhost:5432/knowbase"


def test_local_engine_uses_client_side_pooling() -> None:
    engine = create_db_engine(DATABASE_URL, environment="local")

    assert isinstance(engine.pool, QueuePool)
    engine.dispose()


def test_production_engine_delegates_pooling_to_neon() -> None:
    engine = create_db_engine(DATABASE_URL, environment="production")

    assert isinstance(engine.pool, NullPool)
    engine.dispose()
