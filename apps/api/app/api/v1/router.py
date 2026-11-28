"""Aggregate all version 1 API routers."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin_users,
    attachments,
    auth,
    categories,
    faq,
    health,
    knowledge,
    notifications,
    tickets,
    users,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(health.router)
api_router.include_router(users.router)
api_router.include_router(admin_users.router)
api_router.include_router(tickets.router)
api_router.include_router(attachments.router)
api_router.include_router(knowledge.router)
api_router.include_router(faq.router)
api_router.include_router(categories.router)
api_router.include_router(notifications.router)
