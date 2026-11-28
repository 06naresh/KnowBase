"""Authentication endpoints under `/api/v1/auth`."""

from fastapi import APIRouter, Depends, Request, Response, status

from app.api.deps import (
    CurrentAuthDependency,
    DbSession,
    EmailSenderDependency,
    SettingsDependency,
    verify_trusted_origin,
)
from app.core.security import create_csrf_token
from app.schemas.auth import (
    CurrentUserResponse,
    ForgotPasswordRequest,
    LoginRequest,
    LoginResponse,
    MessageResponse,
    RegisterRequest,
    RegisterResponse,
    ResetPasswordRequest,
    TokenData,
    UserData,
)
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


def _user_data(user) -> UserData:
    return UserData(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        role=user.role.name,
    )


def _set_auth_cookies(
    response: Response,
    settings,
    refresh_token: str,
    csrf_token: str,
) -> None:
    max_age = settings.refresh_token_expire_days * 24 * 60 * 60
    cookie_options = {
        "max_age": max_age,
        "path": "/api/v1/auth",
        "secure": settings.refresh_cookie_secure,
        "samesite": settings.refresh_cookie_samesite,
    }
    response.set_cookie(
        key=settings.refresh_cookie_name,
        value=refresh_token,
        httponly=True,
        **cookie_options,
    )
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        httponly=False,
        **cookie_options,
    )


def _clear_auth_cookies(response: Response, settings) -> None:
    cookie_options = {
        "path": "/api/v1/auth",
        "secure": settings.refresh_cookie_secure,
        "samesite": settings.refresh_cookie_samesite,
    }
    response.delete_cookie(settings.refresh_cookie_name, **cookie_options)
    response.delete_cookie(settings.csrf_cookie_name, **cookie_options)


@router.post(
    "/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED
)
def register(request: RegisterRequest, db: DbSession) -> RegisterResponse:
    """Register a customer account; the backend always assigns CUSTOMER."""
    user = auth_service.register(db, request)
    return RegisterResponse(
        data={
            "id": user.id,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "email": user.email,
            "role": "CUSTOMER",
        },
        message="Registration successful",
    )


@router.post("/login", response_model=LoginResponse)
def login(
    request: LoginRequest,
    response: Response,
    http_request: Request,
    db: DbSession,
    settings: SettingsDependency,
) -> LoginResponse:
    """Authenticate a user and set cookie-only refresh credentials."""
    result = auth_service.login(
        db, settings, request, http_request.headers.get("user-agent")
    )
    _set_auth_cookies(
        response,
        settings,
        result.refresh_token,
        create_csrf_token(settings, result.session_id),
    )
    return LoginResponse(
        data=TokenData(
            access_token=result.access_token,
            token_type="bearer",
            expires_in=result.expires_in,
            user=_user_data(result.user),
        )
    )


@router.post(
    "/refresh",
    response_model=LoginResponse,
    dependencies=[Depends(verify_trusted_origin)],
)
def refresh(
    response: Response,
    http_request: Request,
    db: DbSession,
    settings: SettingsDependency,
) -> LoginResponse:
    """Rotate the refresh token and issue a new access token."""
    result = auth_service.refresh(
        db,
        settings,
        http_request.cookies.get(settings.refresh_cookie_name),
        http_request.headers.get("X-CSRF-Token"),
        http_request.headers.get("user-agent"),
    )
    _set_auth_cookies(
        response,
        settings,
        result.refresh_token,
        create_csrf_token(settings, result.session_id),
    )
    return LoginResponse(
        data=TokenData(
            access_token=result.access_token,
            token_type="bearer",
            expires_in=result.expires_in,
            user=_user_data(result.user),
        )
    )


@router.post(
    "/logout",
    response_model=MessageResponse,
    dependencies=[Depends(verify_trusted_origin)],
)
def logout(
    response: Response,
    http_request: Request,
    db: DbSession,
    settings: SettingsDependency,
    auth: CurrentAuthDependency,
) -> MessageResponse:
    """Revoke the current refresh session and clear authentication cookies."""
    auth_service.verify_logout_csrf(
        settings,
        http_request.headers.get("X-CSRF-Token"),
        http_request.cookies.get(settings.csrf_cookie_name),
        auth.session_id,
    )
    auth_service.logout(db, auth.session_id)
    _clear_auth_cookies(response, settings)
    return MessageResponse(message="Logout successful")


@router.get("/me", response_model=CurrentUserResponse)
def get_current_user(auth: CurrentAuthDependency) -> CurrentUserResponse:
    """Return the authenticated account's current role and profile."""
    return CurrentUserResponse(
        data=_user_data(auth.user), message="Current user retrieved"
    )


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    request: ForgotPasswordRequest,
    db: DbSession,
    settings: SettingsDependency,
    email_sender: EmailSenderDependency,
) -> MessageResponse:
    """Request a password reset without revealing whether an account exists."""
    auth_service.forgot_password(db, settings, request, email_sender)
    return MessageResponse(
        message="If the account is eligible, a password reset link has been sent"
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    request: ResetPasswordRequest, db: DbSession
) -> MessageResponse:
    """Set a new password using a single-use reset token."""
    auth_service.reset_password(db, request)
    return MessageResponse(message="Password reset successful")
