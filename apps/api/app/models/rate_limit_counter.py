"""Shared rate-limit counter persisted in PostgreSQL."""

from datetime import datetime

from sqlalchemy import DateTime, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class RateLimitCounter(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One fixed-window counter for a scope and identifier."""

    __tablename__ = "rate_limit_counters"
    __table_args__ = (
        UniqueConstraint(
            "scope",
            "identifier_hash",
            "window_start",
            name="uq_rate_limit_counter_scope_identifier_window",
        ),
    )

    scope: Mapped[str] = mapped_column(String(64), nullable=False)
    identifier_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    window_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
