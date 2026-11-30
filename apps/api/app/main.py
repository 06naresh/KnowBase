"""FastAPI application entry point."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.errors import ApiError, ErrorCode
from app.core.logging import configure_logging
from app.core.rate_limiting import enforce_rate_limits

logger = logging.getLogger(__name__)


def _error_response(
    status_code: int, code: str, message: str, details: list[dict] | None = None
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message, "details": details or []}},
    )


def create_app() -> FastAPI:
    """Build the application with environment-specific configuration."""
    settings = get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(title="KnowBase API", version="0.1.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
    )

    @app.middleware("http")
    async def rate_limit_requests(request: Request, call_next):
        """Apply shared PostgreSQL-backed limits to abuse-prone routes."""
        return await enforce_rate_limits(request, call_next)

    security_headers = {
        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
    }
    if settings.environment == "production":
        security_headers["Strict-Transport-Security"] = (
            "max-age=31536000; includeSubDomains; preload"
        )

    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        """Apply baseline API response headers to every response."""
        response = await call_next(request)
        for name, value in security_headers.items():
            response.headers.setdefault(name, value)
        return response

    @app.exception_handler(ApiError)
    async def api_error_handler(_: Request, exc: ApiError) -> JSONResponse:
        return _error_response(
            exc.status_code, exc.code, exc.message, exc.details
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        _: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details = [
            {"field": ".".join(str(part) for part in error["loc"][1:]), "message": error["msg"]}
            for error in exc.errors()
        ]
        return _error_response(
            422,
            ErrorCode.VALIDATION_ERROR,
            "The supplied information is invalid",
            details,
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_error_handler(
        _: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        code = {
            401: ErrorCode.AUTHENTICATION_REQUIRED,
            403: ErrorCode.PERMISSION_DENIED,
            404: ErrorCode.RESOURCE_NOT_FOUND,
            409: ErrorCode.RESOURCE_CONFLICT,
        }.get(exc.status_code, ErrorCode.INTERNAL_SERVER_ERROR)
        return _error_response(exc.status_code, code, str(exc.detail))

    @app.exception_handler(Exception)
    async def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled API error", exc_info=exc)
        response = _error_response(
            500,
            ErrorCode.INTERNAL_SERVER_ERROR,
            "An unexpected error occurred",
        )
        # This handler runs in Starlette's outermost ServerErrorMiddleware, outside
        # CORSMiddleware and the security-header middleware, so their response
        # headers must be applied here as well.
        for name, value in security_headers.items():
            response.headers.setdefault(name, value)
        origin = request.headers.get("origin")
        if origin and origin in get_settings().allowed_cors_origins:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Vary"] = "Origin"
        return response

    app.include_router(api_router, prefix="/api/v1")
    return app


app = create_app()
