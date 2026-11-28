"""Aggregate all version 1 API routers."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    admin_users,
    attachments,
    audit_logs,
    auth,
    categories,
    faq,
    health,
    knowledge,
    notifications,
    reports,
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
api_router.include_router(admin.router)
api_router.include_router(reports.router)
api_router.include_router(audit_logs.router)
