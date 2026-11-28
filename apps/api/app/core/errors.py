"""Application-level API errors and stable error codes."""

from typing import Any


class ApiError(Exception):
    """Error carrying the public API status, code, and message."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details or []


class ErrorCode:
    """Stable error codes documented in `docs/api-contracts.md`."""

    VALIDATION_ERROR = "VALIDATION_ERROR"
    AUTHENTICATION_REQUIRED = "AUTHENTICATION_REQUIRED"
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS"
    TOKEN_EXPIRED = "TOKEN_EXPIRED"
    PERMISSION_DENIED = "PERMISSION_DENIED"
    RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND"
    RESOURCE_CONFLICT = "RESOURCE_CONFLICT"
    INVALID_STATUS_TRANSITION = "INVALID_STATUS_TRANSITION"
    FILE_TOO_LARGE = "FILE_TOO_LARGE"
    UNSUPPORTED_FILE_TYPE = "UNSUPPORTED_FILE_TYPE"
    ATTACHMENT_LIMIT_REACHED = "ATTACHMENT_LIMIT_REACHED"
    INVALID_FILE_CONTENT = "INVALID_FILE_CONTENT"
    ATTACHMENT_STORAGE_ERROR = "ATTACHMENT_STORAGE_ERROR"
    LAST_ACTIVE_ADMIN_REQUIRED = "LAST_ACTIVE_ADMIN_REQUIRED"
    RATE_LIMITED = "RATE_LIMITED"
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR"
