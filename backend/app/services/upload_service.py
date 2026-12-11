import uuid
from pathlib import Path

from fastapi import UploadFile

BACKEND_ROOT = Path(__file__).resolve().parents[2]
UPLOADS_ROOT = BACKEND_ROOT / "uploads"
EVENT_UPLOADS_DIR = UPLOADS_ROOT / "events"
SAMPLE_UPLOADS_DIR = UPLOADS_ROOT / "samples"

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

ALLOWED_EXTENSIONS = {
    ".jpg": "jpeg",
    ".jpeg": "jpeg",
    ".png": "png",
    ".webp": "webp",
}

ALLOWED_MIME_TO_KIND = {
    "image/jpeg": "jpeg",
    "image/jpg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
}


class InvalidImageError(Exception):
    """Raised when an uploaded file is empty, unsupported, or fails magic-byte verification."""


class ImageTooLargeError(Exception):
    """Raised when an uploaded image exceeds the allowed byte limit."""


def ensure_upload_directories() -> None:
    """Create upload subdirectories if they do not yet exist."""
    EVENT_UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    SAMPLE_UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


def _detect_image_kind(data: bytes) -> str | None:
    """Inspect magic bytes to confirm actual JPEG, PNG, or WebP payload."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


async def save_event_poster(upload: UploadFile) -> str:
    """Validate and persist an uploaded event poster, returning its relative public path."""
    ensure_upload_directories()

    filename = upload.filename or ""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise InvalidImageError(
            "Invalid file format. Only JPG, JPEG, PNG, and WebP images are allowed.",
        )

    content_type = (upload.content_type or "").lower()
    if content_type and content_type not in ALLOWED_MIME_TO_KIND:
        raise InvalidImageError(
            "Invalid image content type. Only JPG, JPEG, PNG, and WebP images are allowed.",
        )

    data = await upload.read(MAX_IMAGE_SIZE_BYTES + 1)
    if len(data) == 0:
        raise InvalidImageError("Uploaded image file is empty.")
    if len(data) > MAX_IMAGE_SIZE_BYTES:
        raise ImageTooLargeError("Image file exceeds the maximum allowed size of 5 MB.")

    detected_kind = _detect_image_kind(data)
    expected_kind = ALLOWED_EXTENSIONS[ext]
    if detected_kind is None or detected_kind != expected_kind:
        raise InvalidImageError(
            "Uploaded file contents do not match an authentic JPG, PNG, or WebP image.",
        )

    safe_filename = f"{uuid.uuid4().hex}{ext}"
    target_path = EVENT_UPLOADS_DIR / safe_filename
    target_path.write_bytes(data)

    return f"/uploads/events/{safe_filename}"
