"""Request and response schemas for knowledge base APIs."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.content_sanitization import sanitize_plain_text, sanitize_rich_html
from app.schemas.auth import StrictRequestModel
from app.schemas.user import Pagination

ApprovedArticleStatus = Literal["DRAFT", "PUBLISHED", "ARCHIVED"]


class CreateKnowledgeCategoryRequest(StrictRequestModel):
    """Administrator request to create a knowledge category."""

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


class UpdateKnowledgeCategoryRequest(StrictRequestModel):
    """Allowlisted knowledge category update request."""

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
    def require_at_least_one_field(self) -> "UpdateKnowledgeCategoryRequest":
        if not self.model_fields_set:
            raise ValueError("At least one category field is required")
        return self


class CreateTagRequest(StrictRequestModel):
    """Administrator request to create a reusable article tag."""

    name: str = Field(min_length=1, max_length=100)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = sanitize_plain_text(value)
        if not cleaned:
            raise ValueError("Tag name is required")
        return cleaned


class CreateArticleRequest(StrictRequestModel):
    """Article creation request; the author comes from authentication."""

    title: str = Field(min_length=1, max_length=255)
    summary: str | None = Field(default=None, max_length=1000)
    content: str = Field(min_length=1, max_length=100_000)
    category_id: uuid.UUID | None = None
    tags: list[str] = Field(default_factory=list, max_length=20)
    status: ApprovedArticleStatus = "DRAFT"
    is_featured: bool = False

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        cleaned = sanitize_plain_text(value)
        if not cleaned:
            raise ValueError("Article title is required")
        return cleaned

    @field_validator("summary")
    @classmethod
    def clean_summary(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return sanitize_plain_text(value) or None

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str) -> str:
        cleaned = sanitize_rich_html(value)
        if not cleaned.strip():
            raise ValueError("Article content is required")
        return cleaned

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, values: list[str]) -> list[str]:
        cleaned: list[str] = []
        seen: set[str] = set()
        for value in values:
            tag = sanitize_plain_text(value)
            if not tag or len(tag) > 100:
                raise ValueError("Each tag must be between 1 and 100 characters")
            if tag.casefold() not in seen:
                seen.add(tag.casefold())
                cleaned.append(tag)
        if len(cleaned) > 20:
            raise ValueError("An article may have at most 20 tags")
        return cleaned


class UpdateArticleRequest(StrictRequestModel):
    """Allowlisted article update request, including unpublishing."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    summary: str | None = Field(default=None, max_length=1000)
    content: str | None = Field(default=None, min_length=1, max_length=100_000)
    category_id: uuid.UUID | None = None
    tags: list[str] | None = Field(default=None, max_length=20)
    status: ApprovedArticleStatus | None = None
    is_featured: bool | None = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = sanitize_plain_text(value)
        if not cleaned:
            raise ValueError("Article title cannot be empty")
        return cleaned

    @field_validator("summary")
    @classmethod
    def clean_summary(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return sanitize_plain_text(value) or None

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = sanitize_rich_html(value)
        if not cleaned.strip():
            raise ValueError("Article content cannot be empty")
        return cleaned

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, values: list[str] | None) -> list[str] | None:
        if values is None:
            return None
        cleaned: list[str] = []
        seen: set[str] = set()
        for value in values:
            tag = sanitize_plain_text(value)
            if not tag or len(tag) > 100:
                raise ValueError("Each tag must be between 1 and 100 characters")
            if tag.casefold() not in seen:
                seen.add(tag.casefold())
                cleaned.append(tag)
        return cleaned

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> "UpdateArticleRequest":
        if not self.model_fields_set:
            raise ValueError("At least one article field is required")
        return self


class CategoryBriefData(BaseModel):
    """Minimal category representation embedded in article responses."""

    id: uuid.UUID
    name: str
    slug: str


class KnowledgeCategoryData(BaseModel):
    """Knowledge category representation."""

    id: uuid.UUID
    name: str
    slug: str
    description: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TagData(BaseModel):
    """Reusable article tag representation."""

    id: uuid.UUID
    name: str
    slug: str
    created_at: datetime


class AuthorBriefData(BaseModel):
    """Safe article-author representation."""

    id: uuid.UUID
    first_name: str
    last_name: str | None


class ArticleSummaryData(BaseModel):
    """Article list representation without article body content."""

    id: uuid.UUID
    title: str
    slug: str
    summary: str | None
    status: str
    is_featured: bool
    view_count: int
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime
    category: CategoryBriefData | None
    tags: list[TagData]


class ArticleData(ArticleSummaryData):
    """Full article representation for public or administrative detail."""

    content: str
    author: AuthorBriefData
    related_articles: list[ArticleSummaryData]


class ArticleListResponse(BaseModel):
    """Paginated article list response."""

    data: list[ArticleSummaryData]
    pagination: Pagination


class ArticleResponse(BaseModel):
    """Single article response envelope."""

    data: ArticleData
    message: str


class CategoryListResponse(BaseModel):
    """Knowledge category list envelope."""

    data: list[KnowledgeCategoryData]
    message: str


class CategoryResponse(BaseModel):
    """Single knowledge category envelope."""

    data: KnowledgeCategoryData
    message: str


class TagListResponse(BaseModel):
    """Article tag list envelope."""

    data: list[TagData]
    message: str


class TagResponse(BaseModel):
    """Single article tag envelope."""

    data: TagData
    message: str


class ContentDeletedData(BaseModel):
    """Confirmation that a managed content record was removed."""

    id: uuid.UUID
    deleted: bool = True


class ContentDeletedResponse(BaseModel):
    """Content deletion envelope."""

    data: ContentDeletedData
    message: str
