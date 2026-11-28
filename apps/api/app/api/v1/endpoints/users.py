"""User profile and administrator user-management endpoints."""

import math
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import (
    CurrentAuth,
    CurrentAuthDependency,
    DbSession,
    require_admin,
    require_self_or_admin,
    require_user_management,
)
from app.schemas.user import (
    AdminUserUpdateRequest,
    Pagination,
    RoleUpdateRequest,
    RoleUpdateResponse,
    SelfUpdateRequest,
    StatusUpdateRequest,
    StatusUpdateResponse,
    UserDetailData,
    UserListResponse,
    UserResponse,
)
from app.services import users as user_service

router = APIRouter(prefix="/users", tags=["users"])

AdminAuth = Annotated[CurrentAuth, Depends(require_admin)]
UserManagementAuth = Annotated[CurrentAuth, Depends(require_user_management)]


def _user_response(user, message: str) -> UserResponse:
    return UserResponse(data=user_service.build_details(user), message=message)


@router.get("/me", response_model=UserResponse)
def get_my_profile(auth: CurrentAuthDependency) -> UserResponse:
    """Return the current user's safe profile details."""
    return _user_response(auth.user, "Profile retrieved")


@router.patch("/me", response_model=UserResponse)
def update_my_profile(
    request: SelfUpdateRequest, auth: CurrentAuthDependency, db: DbSession
) -> UserResponse:
    """Update only the fields customers and agents are allowed to change."""
    user = user_service.update_self(db, auth.user.id, request)
    return _user_response(user, "Profile updated successfully")


@router.get("", response_model=UserListResponse, dependencies=[Depends(require_admin)])
def list_users(
    _: UserManagementAuth,
    db: DbSession,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=255),
    role: str | None = Query(default=None, pattern="^(CUSTOMER|AGENT|ADMIN)$"),
    is_active: bool | None = Query(default=None),
) -> UserListResponse:
    """Return a paginated administrator view of the user directory."""
    users, total = user_service.list_users(
        db,
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        is_active=is_active,
    )
    return UserListResponse(
        data=[UserDetailData(**user_service.build_details(user)) for user in users],
        pagination=Pagination(
            page=page,
            page_size=page_size,
            total_items=total,
            total_pages=math.ceil(total / page_size) if total else 0,
        ),
    )


@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: uuid.UUID,
    auth: Annotated[CurrentAuth, Depends(require_self_or_admin)],
    db: DbSession,
) -> UserResponse:
    """Return a user's details only to the user themselves or an administrator."""
    target = user_service.get_user_for_view(db, user_id)
    return _user_response(target, "User retrieved")


@router.patch(
    "/{user_id}", response_model=UserResponse, dependencies=[Depends(require_admin)]
)
def update_user(
    user_id: uuid.UUID,
    request: AdminUserUpdateRequest,
    auth: UserManagementAuth,
    db: DbSession,
) -> UserResponse:
    """Update non-security account fields through the administrator workflow."""
    target = user_service.update_user(db, auth.user.id, user_id, request)
    return _user_response(target, "User updated successfully")


@router.patch(
    "/{user_id}/status",
    response_model=StatusUpdateResponse,
    dependencies=[Depends(require_admin), Depends(require_user_management)],
)
def update_status(
    user_id: uuid.UUID,
    request: StatusUpdateRequest,
    auth: AdminAuth,
    db: DbSession,
) -> StatusUpdateResponse:
    """Activate or deactivate an account with last-admin protection."""
    target = user_service.set_status(db, auth.user.id, user_id, request)
    return StatusUpdateResponse(
        data={
            "id": target.id,
            "is_active": target.is_active,
            "deleted_at": target.deleted_at,
            "updated_at": target.updated_at,
        },
        message="Account status updated successfully",
    )


@router.patch(
    "/{user_id}/role",
    response_model=RoleUpdateResponse,
    dependencies=[Depends(require_admin), Depends(require_user_management)],
)
def update_role(
    user_id: uuid.UUID,
    request: RoleUpdateRequest,
    auth: AdminAuth,
    db: DbSession,
) -> RoleUpdateResponse:
    """Change a user's role with live authorization and last-admin protection."""
    target = user_service.change_role(db, auth.user.id, user_id, request)
    return RoleUpdateResponse(
        data={
            "id": target.id,
            "email": target.email,
            "role": target.role.name,
            "updated_at": target.updated_at,
        },
        message="User role updated successfully",
    )
