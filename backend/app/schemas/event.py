import uuid
from datetime import UTC, datetime, time
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _normalize_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


def _validate_safe_image_url(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if cleaned.startswith("/uploads/"):
        return cleaned
    if cleaned.startswith("https://") or cleaned.startswith("http://"):
        return cleaned
    raise ValueError("image_url must be a /uploads/ path or an HTTP(S) URL.")


class _EventBase(BaseModel):
    """Shared validated fields for event creation and updates."""

    event_code: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    venue: str = Field(..., min_length=1, max_length=255)
    venue_address: str | None = Field(default=None, max_length=500)
    city: str | None = Field(default=None, max_length=120)
    category: str = Field(..., min_length=1, max_length=100)
    event_date: datetime
    start_time: time | None = None
    end_time: time | None = None
    ticket_price: Decimal = Field(
        ...,
        ge=Decimal("0"),
        max_digits=10,
        decimal_places=2,
    )
    total_seats: int | None = Field(default=None, ge=0)
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def validate_non_blank_text(cls, value: str) -> str:
        """Trim surrounding whitespace and reject blank text."""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field must not be blank.")
        return cleaned

    @field_validator("description", "venue_address", "city")
    @classmethod
    def clean_optional_text(cls, value: str | None) -> str | None:
        """Trim optional text fields and normalize blank strings to None."""
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        """Reject unsafe URL schemes for stored poster references."""
        return _validate_safe_image_url(value)

    @field_validator("event_date")
    @classmethod
    def ensure_timezone_aware(cls, value: datetime) -> datetime:
        """Normalize naive datetimes to UTC."""
        return _normalize_utc(value)

    @model_validator(mode="after")
    def validate_schedule_and_capacity(self) -> "_EventBase":
        """Ensure end_time is after start_time when both times are supplied."""
        if (
            self.start_time is not None
            and self.end_time is not None
            and self.end_time <= self.start_time
        ):
            raise ValueError("end_time must be after start_time.")
        return self


class EventCreateRequest(_EventBase):
    """Request payload for creating a new event."""

    available_seats: int = Field(..., gt=0)

    @model_validator(mode="after")
    def validate_available_within_total(self) -> "EventCreateRequest":
        """Ensure available seats never exceed total seats when total_seats is set."""
        if self.total_seats is not None and self.available_seats > self.total_seats:
            raise ValueError("available_seats cannot exceed total_seats.")
        return self


class EventUpdateRequest(_EventBase):
    """Request payload for updating an existing event."""

    available_seats: int = Field(..., ge=0)

    @model_validator(mode="after")
    def validate_available_within_total(self) -> "EventUpdateRequest":
        """Ensure available seats never exceed total seats when total_seats is set."""
        if self.total_seats is not None and self.available_seats > self.total_seats:
            raise ValueError("available_seats cannot exceed total_seats.")
        return self


class EventSearchFilters(BaseModel):
    """Query parameters for searching and filtering upcoming events."""

    name: str | None = Field(default=None, max_length=255)
    venue: str | None = Field(default=None, max_length=255)
    category: str | None = Field(default=None, max_length=100)
    start_date: datetime | None = None
    end_date: datetime | None = None
    min_price: Decimal | None = Field(default=None, ge=Decimal("0"))
    max_price: Decimal | None = Field(default=None, ge=Decimal("0"))

    @field_validator("start_date", "end_date")
    @classmethod
    def ensure_filter_timezone(cls, value: datetime | None) -> datetime | None:
        """Normalize naive filter datetimes to UTC."""
        if value is None:
            return None
        return _normalize_utc(value)

    @model_validator(mode="after")
    def validate_ranges(self) -> "EventSearchFilters":
        """Ensure date and price bounds are logically ordered."""
        if self.start_date and self.end_date and self.start_date > self.end_date:
            raise ValueError("start_date must be less than or equal to end_date.")
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price must be less than or equal to max_price.")
        return self


class EventImageUploadResponse(BaseModel):
    """Response payload returned after a successful event poster upload."""

    image_url: str


class EventResponse(BaseModel):
    """Public event representation."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_code: str
    name: str
    description: str | None = None
    venue: str
    venue_address: str | None = None
    city: str | None = None
    category: str
    event_date: datetime
    start_time: time | None = None
    end_time: time | None = None
    ticket_price: Decimal
    total_seats: int | None = None
    available_seats: int
    image_url: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
