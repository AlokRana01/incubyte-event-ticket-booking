import uuid
from datetime import UTC, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _normalize_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


class _EventBase(BaseModel):
    """Shared validated fields for event creation and updates."""

    event_code: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=255)
    venue: str = Field(..., min_length=1, max_length=255)
    category: str = Field(..., min_length=1, max_length=100)
    event_date: datetime
    ticket_price: Decimal = Field(
        ...,
        ge=Decimal("0"),
        max_digits=10,
        decimal_places=2,
    )

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def validate_non_blank_text(cls, value: str) -> str:
        """Trim surrounding whitespace and reject blank text."""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field must not be blank.")
        return cleaned

    @field_validator("event_date")
    @classmethod
    def ensure_timezone_aware(cls, value: datetime) -> datetime:
        """Normalize naive datetimes to UTC."""
        return _normalize_utc(value)


class EventCreateRequest(_EventBase):
    """Request payload for creating a new event."""

    available_seats: int = Field(..., gt=0)


class EventUpdateRequest(_EventBase):
    """Request payload for updating an existing event."""

    available_seats: int = Field(..., ge=0)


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


class EventResponse(BaseModel):
    """Public event representation."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_code: str
    name: str
    venue: str
    category: str
    event_date: datetime
    ticket_price: Decimal
    available_seats: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
