"""Request and response schemas for FAQ APIs."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.content_sanitization import sanitize_plain_text, sanitize_rich_html
from app.schemas.auth import StrictRequestModel
from app.schemas.user import Pagination


class CreateFaqCategoryRequest(StrictRequestModel):
    """Administrator request to create an FAQ category."""

    name: str = Field(min_length=1, max_length=150)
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


class UpdateFaqCategoryRequest(StrictRequestModel):
    """Allowlisted FAQ category update request."""

    name: str | None = Field(default=None, min_length=1, max_length=150)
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
    def require_at_least_one_field(self) -> "UpdateFaqCategoryRequest":
        if not self.model_fields_set:
            raise ValueError("At least one category field is required")
        return self


class CreateFaqRequest(StrictRequestModel):
    """Administrator request to create an FAQ entry."""

    question: str = Field(min_length=1, max_length=500)
    answer: str = Field(min_length=1, max_length=100_000)
    category_id: uuid.UUID | None = None
    display_order: int = Field(default=0, ge=0, le=1_000_000)
    is_published: bool = False

    @field_validator("question")
    @classmethod
    def clean_question(cls, value: str) -> str:
        cleaned = sanitize_plain_text(value)
        if not cleaned:
            raise ValueError("FAQ question is required")
        return cleaned

    @field_validator("answer")
    @classmethod
    def clean_answer(cls, value: str) -> str:
        cleaned = sanitize_rich_html(value)
        if not cleaned.strip():
            raise ValueError("FAQ answer is required")
        return cleaned


class UpdateFaqRequest(StrictRequestModel):
    """Allowlisted FAQ update request, including publication changes."""

    question: str | None = Field(default=None, min_length=1, max_length=500)
    answer: str | None = Field(default=None, min_length=1, max_length=100_000)
    category_id: uuid.UUID | None = None
    display_order: int | None = Field(default=None, ge=0, le=1_000_000)
    is_published: bool | None = None

    @field_validator("question")
    @classmethod
    def clean_question(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = sanitize_plain_text(value)
        if not cleaned:
            raise ValueError("FAQ question cannot be empty")
        return cleaned

    @field_validator("answer")
    @classmethod
    def clean_answer(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = sanitize_rich_html(value)
        if not cleaned.strip():
            raise ValueError("FAQ answer cannot be empty")
        return cleaned

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> "UpdateFaqRequest":
        if not self.model_fields_set:
            raise ValueError("At least one FAQ field is required")
        return self


class FaqCategoryBriefData(BaseModel):
    """Minimal FAQ category representation embedded in FAQ responses."""

    id: uuid.UUID
    name: str
    slug: str


class FaqCategoryData(BaseModel):
    """FAQ category representation."""

    id: uuid.UUID
    name: str
    slug: str
    description: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class FaqData(BaseModel):
    """Safe FAQ representation."""

    id: uuid.UUID
    question: str
    answer: str
    category: FaqCategoryBriefData | None
    display_order: int
    is_published: bool
    created_at: datetime
    updated_at: datetime


class FaqListResponse(BaseModel):
    """Paginated FAQ list response."""

    data: list[FaqData]
    pagination: Pagination


class FaqResponse(BaseModel):
    """Single FAQ response envelope."""

    data: FaqData
    message: str


class FaqCategoryListResponse(BaseModel):
    """FAQ category list envelope."""

    data: list[FaqCategoryData]
    message: str


class FaqCategoryResponse(BaseModel):
    """Single FAQ category envelope."""

    data: FaqCategoryData
    message: str
