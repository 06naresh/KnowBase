"""Administrator-only account creation, deletion, and restoration endpoints."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import CurrentAuth, DbSession, require_admin, require_user_management
from app.schemas.user import (
    AdminCreateUserRequest,
    StatusUpdateResponse,
    UserCreatedResponse,
    UserResponse,
)
from app.services import users as user_service

router = APIRouter(
    prefix="/admin/users",
    tags=["admin-users"],
    dependencies=[Depends(require_admin), Depends(require_user_management)],
)

AdminAuth = Annotated[CurrentAuth, Depends(require_admin)]


@router.post(
    "", response_model=UserCreatedResponse, status_code=status.HTTP_201_CREATED
)
def create_user(
    request: AdminCreateUserRequest, db: DbSession, auth: AdminAuth
) -> UserCreatedResponse:
    """Create a CUSTOMER, AGENT, or ADMIN account through the admin workflow."""
    user = user_service.create_user(db, auth.user.id, request)
    return UserCreatedResponse(
        data={
            "id": user.id,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "email": user.email,
            "role": user.role.name,
            "is_active": user.is_active,
            "created_at": user.created_at,
        },
        message="User created successfully",
    )


@router.delete("/{user_id}", response_model=StatusUpdateResponse)
def delete_user(
    user_id: uuid.UUID,
    db: DbSession,
    auth: AdminAuth,
    reason: str | None = Query(default=None, max_length=500),
) -> StatusUpdateResponse:
    """Soft-delete an account while preserving operational history."""
    user = user_service.soft_delete(db, auth.user.id, user_id, reason)
    return StatusUpdateResponse(
        data={
            "id": user.id,
            "is_active": user.is_active,
            "deleted_at": user.deleted_at,
            "updated_at": user.updated_at,
        },
        message="User account deactivated successfully",
    )


@router.post("/{user_id}/restore", response_model=UserResponse)
def restore_user(
    user_id: uuid.UUID, db: DbSession, auth: AdminAuth
) -> UserResponse:
    """Restore a soft-deleted account without restoring revoked sessions."""
    user = user_service.restore(db, auth.user.id, user_id)
    return UserResponse(
        data=user_service.build_details(user),
        message="User account restored successfully",
    )
