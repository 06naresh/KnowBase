"""Request and response schemas for administrative ticket-category management."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.content_sanitization import sanitize_plain_text
from app.schemas.auth import StrictRequestModel


class CreateTicketCategoryRequest(StrictRequestModel):
    """Administrator request to create a ticket category."""

    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    is_active: bool = True

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = sanitize_plain_text(value)
        if not cleaned:
            raise ValueError("Category name is required")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return sanitize_plain_text(value) or None


class UpdateTicketCategoryRequest(StrictRequestModel):
    """Allowlisted ticket-category update request."""

    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    is_active: bool | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = sanitize_plain_text(value)
        if not cleaned:
            raise ValueError("Category name cannot be empty")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return sanitize_plain_text(value) or None

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> "UpdateTicketCategoryRequest":
        if not self.model_fields_set:
            raise ValueError("At least one category field is required")
        return self


class TicketCategoryDetailData(BaseModel):
    """Administrative ticket-category representation.

    The approved schema has no persisted ticket-category slug column, so the
    safe slug is derived from the unique category name on read.
    """

    id: uuid.UUID
    name: str
    slug: str
    description: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TicketCategoryDetailResponse(BaseModel):
    """Envelope for single-category operations."""

    data: TicketCategoryDetailData
    message: str
