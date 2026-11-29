"""SQLAlchemy models for the approved KnowBase schema."""

from app.models.audit_log import AuditLog
from app.models.base import Base
from app.models.faq import Faq, FaqCategory
from app.models.knowledge import ArticleTag, KnowledgeArticle, KnowledgeCategory, KnowledgeTag
from app.models.notification import Notification
from app.models.password_reset_token import PasswordResetToken
from app.models.permission import Permission, RolePermission
from app.models.rate_limit_counter import RateLimitCounter
from app.models.role import Role
from app.models.ticket import (
    Ticket,
    TicketAssignment,
    TicketAttachment,
    TicketCategory,
    TicketInternalNote,
    TicketMessage,
    TicketStatusHistory,
)
from app.models.user import User, UserProfile, UserSession

__all__ = [
    "ArticleTag",
    "AuditLog",
    "Base",
    "Faq",
    "FaqCategory",
    "KnowledgeArticle",
    "KnowledgeCategory",
    "KnowledgeTag",
    "Notification",
    "PasswordResetToken",
    "Permission",
    "Role",
    "RolePermission",
    "RateLimitCounter",
    "Ticket",
    "TicketAssignment",
    "TicketAttachment",
    "TicketCategory",
    "TicketInternalNote",
    "TicketMessage",
    "TicketStatusHistory",
    "User",
    "UserProfile",
    "UserSession",
]
