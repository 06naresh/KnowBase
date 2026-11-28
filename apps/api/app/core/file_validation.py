"""Backend validation and safe response metadata for ticket attachments."""

import re
import unicodedata
import uuid
from dataclasses import dataclass
from urllib.parse import quote

from app.core.errors import ApiError, ErrorCode

MAX_ATTACHMENT_SIZE_BYTES = 2 * 1024 * 1024

ALLOWED_EXTENSIONS: dict[str, str] = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}

_EXTENSION_FORMATS: dict[str, str] = {
    ".pdf": "pdf",
    ".png": "png",
    ".jpg": "jpeg",
    ".jpeg": "jpeg",
}

_FILE_SIGNATURES: dict[str, tuple[bytes, ...]] = {
    "pdf": (b"%PDF-",),
    "png": (b"\x89PNG\r\n\x1a\n",),
    "jpeg": (b"\xff\xd8\xff",),
}


@dataclass(frozen=True)
class ValidatedUpload:
    """An upload that passed every approved backend validation check."""

    storage_key: uuid.UUID
    original_filename: str
    content_type: str
    extension: str
    file_size: int
    content: bytes


def _invalid_content(message: str) -> ApiError:
    return ApiError(422, ErrorCode.INVALID_FILE_CONTENT, message)


def _unsupported(message: str) -> ApiError:
    return ApiError(415, ErrorCode.UNSUPPORTED_FILE_TYPE, message)


def sanitize_original_filename(filename: str | None) -> str:
    """Return a display-safe basename without trusting client paths."""
    if not filename:
        raise _invalid_content("A filename is required")

    if "/" in filename or "\\" in filename or "\x00" in filename or ".." in filename:
        raise _invalid_content("Unsafe filenames are not permitted")

    cleaned = "".join(
        "_" if unicodedata.category(character).startswith("C") else character
        for character in filename
    ).strip()
    if not cleaned or cleaned in {".", ".."} or len(cleaned) > 255:
        raise _invalid_content("The filename is invalid or too long")
    return cleaned


def _extract_extension(filename: str) -> str:
    parts = [part.lower() for part in filename.split(".") if part]
    if len(parts) < 2:
        raise _unsupported("The file has no extension")

    extension = f".{parts[-1]}"
    if extension not in ALLOWED_EXTENSIONS:
        raise _unsupported("The file extension is not permitted")

    for earlier in parts[1:-1]:
        earlier_extension = f".{earlier}"
        if (
            earlier_extension in ALLOWED_EXTENSIONS
            and earlier_extension != extension
        ):
            raise _unsupported("The filename contains conflicting file extensions")
    return extension


def _detect_signature(content: bytes) -> str | None:
    for file_format, signatures in _FILE_SIGNATURES.items():
        if any(content.startswith(signature) for signature in signatures):
            return file_format
    return None


def validate_upload(
    *, filename: str | None, declared_content_type: str | None, content: bytes
) -> ValidatedUpload:
    """Validate size, filename, extension, declared MIME, and real signature."""
    if len(content) > MAX_ATTACHMENT_SIZE_BYTES:
        raise ApiError(
            413,
            ErrorCode.FILE_TOO_LARGE,
            "Attachments must not exceed 2 MB",
        )
    if not content:
        raise _invalid_content("Empty files are not permitted")

    original_filename = sanitize_original_filename(filename)
    extension = _extract_extension(original_filename)
    expected_content_type = ALLOWED_EXTENSIONS[extension]
    declared = (
        declared_content_type.split(";", 1)[0].strip().lower()
        if declared_content_type
        else ""
    )
    if declared != expected_content_type:
        raise _unsupported("The declared MIME type does not match the extension")

    detected_format = _detect_signature(content)
    if detected_format is None:
        raise _invalid_content("The file signature is not recognized")
    if detected_format != _EXTENSION_FORMATS[extension]:
        raise _unsupported("The file signature does not match the extension")

    return ValidatedUpload(
        storage_key=uuid.uuid4(),
        original_filename=original_filename,
        content_type=expected_content_type,
        extension=extension,
        file_size=len(content),
        content=content,
    )


def safe_content_disposition(filename: str) -> str:
    """Build a download header that cannot inject headers or leak paths."""
    cleaned = re.sub(r"[^\w.\-() ]+", "_", filename, flags=re.UNICODE)
    cleaned = re.sub(r"[\r\n]+", "_", cleaned).strip(" .") or "attachment"
    ascii_fallback = cleaned.encode("ascii", "ignore").decode() or "attachment"
    ascii_fallback = ascii_fallback.replace('"', "_").replace("\\", "_")
    encoded = quote(cleaned)
    return f'attachment; filename="{ascii_fallback}"; filename*=UTF-8\'\'{encoded}'
