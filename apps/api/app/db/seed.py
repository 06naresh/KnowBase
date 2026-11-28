"""Idempotent seed loader for controlled lookup data."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.constants import (
    FAQ_CATEGORIES,
    KNOWLEDGE_CATEGORIES,
    PERMISSION_NAMES,
    ROLE_PERMISSIONS,
    TICKET_CATEGORIES,
)
from app.models import (
    FaqCategory,
    KnowledgeCategory,
    Permission,
    Role,
    RolePermission,
    TicketCategory,
)


def _get_or_create(session: Session, model: type, **unique_values):
    instance = session.scalar(select(model).filter_by(**unique_values))
    if instance is None:
        instance = model(**unique_values)
        session.add(instance)
        session.flush()
    return instance


def seed_lookup_data(session: Session) -> None:
    """Insert missing roles, permissions, mappings, and default categories."""
    roles = {name: _get_or_create(session, Role, name=name) for name in ROLE_PERMISSIONS}
    permissions = {
        name: _get_or_create(session, Permission, name=name)
        for name in PERMISSION_NAMES
    }

    for role_name, permission_names in ROLE_PERMISSIONS.items():
        role = roles[role_name]
        for permission_name in permission_names:
            permission = permissions[permission_name]
            if session.get(RolePermission, (role.id, permission.id)) is None:
                session.add(
                    RolePermission(role_id=role.id, permission_id=permission.id)
                )

    for name in TICKET_CATEGORIES:
        _get_or_create(session, TicketCategory, name=name)

    for name, slug in KNOWLEDGE_CATEGORIES:
        _get_or_create(session, KnowledgeCategory, name=name, slug=slug)

    for name, slug in FAQ_CATEGORIES:
        _get_or_create(session, FaqCategory, name=name, slug=slug)

    session.commit()
