"""Controlled lookup values used by the initial seed process."""

APPROVED_ROLES = ("CUSTOMER", "AGENT", "ADMIN")

PERMISSION_NAMES = (
    "ticket.create",
    "ticket.view_own",
    "ticket.view_assigned",
    "ticket.view_all",
    "ticket.reply",
    "ticket.internal_note",
    "ticket.assign",
    "ticket.update_status",
    "user.manage",
    "role.manage",
    "knowledge.manage",
    "faq.manage",
    "audit.view",
    "report.view",
)

ROLE_PERMISSIONS = {
    "CUSTOMER": (
        "ticket.create",
        "ticket.view_own",
        "ticket.reply",
    ),
    "AGENT": (
        "ticket.view_assigned",
        "ticket.reply",
        "ticket.internal_note",
        "ticket.assign",
        "ticket.update_status",
    ),
    "ADMIN": PERMISSION_NAMES,
}

TICKET_CATEGORIES = (
    "Technical Support",
    "Billing",
    "Account Access",
    "General Inquiry",
    "Bug Report",
)

KNOWLEDGE_CATEGORIES = (
    ("Getting Started", "getting-started"),
    ("Account and Billing", "account-and-billing"),
    ("Troubleshooting", "troubleshooting"),
)

FAQ_CATEGORIES = (
    ("General", "general"),
    ("Account", "account"),
    ("Billing", "billing"),
    ("Technical", "technical"),
)
