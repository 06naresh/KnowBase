"""Request and response schemas for user profile and administration endpoints."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.schemas.auth import StrictRequestModel, normalize_email

ApprovedRole = Literal["CUSTOMER", "AGENT", "ADMIN"]


class AdminCreateUserRequest(StrictRequestModel):
    """Administrator-managed account creation request."""

    first_name: str = Field(min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    email: str = Field(max_length=255)
    password: str = Field(min_length=12, max_length=128)
    role: ApprovedRole

    @field_validator("email")
    @classmethod
    def normalize_email_field(cls, value: str) -> str:
        return normalize_email(value)


class SelfUpdateRequest(StrictRequestModel):
    """Fields a user may change on their own profile."""

    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    phone: str | None = Field(default=None, max_length=30)
    avatar_url: str | None = Field(default=None, max_length=2048)
    timezone: str | None = Field(default=None, max_length=100)


class AdminUserUpdateRequest(StrictRequestModel):
    """Non-security fields an administrator may change directly."""

    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    email: str | None = Field(default=None, max_length=255)
    is_verified: bool | None = None

    @field_validator("email")
    @classmethod
    def normalize_email_field(cls, value: str | None) -> str | None:
        return normalize_email(value) if value is not None else None


class StatusUpdateRequest(StrictRequestModel):
    """Account activation or deactivation request."""

    is_active: bool
    reason: str | None = Field(default=None, max_length=500)


class RoleUpdateRequest(StrictRequestModel):
    """Administrator role-change request."""

    role: ApprovedRole


class SoftDeleteRequest(StrictRequestModel):
    """Optional metadata for a soft-delete operation."""

    reason: str | None = Field(default=None, max_length=500)


class UserSummaryData(BaseModel):
    """Safe user summary returned by authenticated endpoints."""

    id: uuid.UUID
    first_name: str
    last_name: str | None
    email: str
    role: str
    is_active: bool
    created_at: datetime


class UserDetailData(UserSummaryData):
    """Safe user detail with lifecycle and profile metadata."""

    is_verified: bool
    updated_at: datetime
    last_login_at: datetime | None
    deleted_at: datetime | None
    phone: str | None = None
    avatar_url: str | None = None
    timezone: str | None = None


class UserCreatedData(UserSummaryData):
    """Safe response payload after administrator account creation."""


class RoleUpdateData(BaseModel):
    """Minimal role-change result."""

    id: uuid.UUID
    email: str
    role: str
    updated_at: datetime


class StatusUpdateData(BaseModel):
    """Account-status operation result."""

    id: uuid.UUID
    is_active: bool
    deleted_at: datetime | None = None
    updated_at: datetime


class Pagination(BaseModel):
    """Consistent page metadata for list endpoints."""

    page: int
    page_size: int
    total_items: int
    total_pages: int


class UserListResponse(BaseModel):
    """Administrator user directory response."""

    data: list[UserDetailData]
    pagination: Pagination


class UserResponse(BaseModel):
    """Single-user response envelope."""

    data: UserDetailData
    message: str


class UserCreatedResponse(BaseModel):
    """Created-user response envelope."""

    data: UserCreatedData
    message: str


class RoleUpdateResponse(BaseModel):
    """Role-change response envelope."""

    data: RoleUpdateData
    message: str


class StatusUpdateResponse(BaseModel):
    """Account-status response envelope."""

    data: StatusUpdateData
    message: str


class MessageResponse(BaseModel):
    """Generic success response."""

    message: str
