"""Allowlist sanitization and slug helpers for managed help content."""

import re
import unicodedata

import bleach

RICH_TEXT_TAGS = (
    "p",
    "br",
    "strong",
    "em",
    "u",
    "s",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
    "h2",
    "h3",
    "h4",
    "a",
)
RICH_TEXT_ATTRIBUTES = {"a": ("href", "title")}
RICH_TEXT_PROTOCOLS = ("http", "https", "mailto")
_DANGEROUS_CONTENT = re.compile(
    r"<(script|style)\b[^>]*>.*?</\1\s*>", re.IGNORECASE | re.DOTALL
)


def _remove_dangerous_content(value: str) -> str:
    return _DANGEROUS_CONTENT.sub("", value)


def sanitize_rich_html(value: str) -> str:
    """Return rich text containing only the approved tags and attributes."""
    return bleach.clean(
        _remove_dangerous_content(value),
        tags=list(RICH_TEXT_TAGS),
        attributes=dict(RICH_TEXT_ATTRIBUTES),
        protocols=list(RICH_TEXT_PROTOCOLS),
        strip=True,
        strip_comments=True,
    )


def sanitize_plain_text(value: str) -> str:
    """Strip markup from a field that must be rendered as plain text."""
    cleaned = bleach.clean(
        _remove_dangerous_content(value),
        tags=[],
        attributes={},
        protocols=[],
        strip=True,
        strip_comments=True,
    )
    return cleaned.strip()


def slugify(value: str, max_length: int) -> str:
    """Build a stable ASCII slug from a content title or category name."""
    normalized = unicodedata.normalize("NFKD", value)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    slug = slug[:max_length].rstrip("-")
    return slug or "item"
