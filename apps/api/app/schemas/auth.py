"""Request and response schemas for authentication endpoints."""

import re
import uuid
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class StrictRequestModel(BaseModel):
    """Reject unexpected fields so clients cannot supply roles or hashes."""

    model_config = ConfigDict(extra="forbid")


def normalize_email(value: str) -> str:
    """Normalize email before uniqueness checks and lookups."""
    normalized = value.strip().lower()
    if not EMAIL_PATTERN.fullmatch(normalized) or len(normalized) > 255:
        raise ValueError("A valid email address is required")
    return normalized


class EmailRequestModel(StrictRequestModel):
    """Request model with normalized email validation."""

    email: str = Field(max_length=255)

    @field_validator("email")
    @classmethod
    def normalize_email_field(cls, value: str) -> str:
        return normalize_email(value)


class RegisterRequest(EmailRequestModel):
    """Public customer registration request."""

    first_name: str = Field(min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    password: str = Field(min_length=12, max_length=128)


class LoginRequest(EmailRequestModel):
    """Authentication request."""

    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(EmailRequestModel):
    """Password-reset request."""


class ResetPasswordRequest(StrictRequestModel):
    """Single-use password-reset confirmation."""

    token: str = Field(min_length=20, max_length=512)
    password: str = Field(min_length=12, max_length=128)


class UserData(BaseModel):
    """Safe user representation returned by authentication endpoints."""

    id: uuid.UUID
    first_name: str
    last_name: str | None
    email: str
    role: str


class RegisterData(BaseModel):
    """Confirmed account data after public registration."""

    id: uuid.UUID
    first_name: str
    last_name: str | None
    email: str
    role: Literal["CUSTOMER"]


class TokenData(BaseModel):
    """Access-token response; refresh tokens are cookie-only."""

    access_token: str
    token_type: Literal["bearer"]
    expires_in: int
    user: UserData


class RegisterResponse(BaseModel):
    data: RegisterData
    message: str


class LoginResponse(BaseModel):
    data: TokenData


class CurrentUserResponse(BaseModel):
    data: UserData
    message: str


class MessageResponse(BaseModel):
    message: str
