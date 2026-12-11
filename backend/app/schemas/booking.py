import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StrictInt

from app.models.booking import BookingStatus


class BookingCreateRequest(BaseModel):
    """Request payload for creating a booking via /api/bookings/."""

    event_id: uuid.UUID
    quantity: StrictInt = Field(..., gt=0)


class EventBookRequest(BaseModel):
    """Request payload for booking tickets via /api/events/{event_id}/book."""

    tickets: StrictInt = Field(..., gt=0)


class EventAddSeatsRequest(BaseModel):
    """Request payload for adding seats via /api/events/{event_id}/add-seats."""

    seats: StrictInt = Field(..., gt=0)


class BookingEventSummary(BaseModel):
    """Summary of the event linked to a booking."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_code: str
    name: str
    venue: str
    city: str | None = None
    category: str
    event_date: datetime
    image_url: str | None = None
    is_active: bool


class BookingResponse(BaseModel):
    """Public booking representation with server-computed price snapshot."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    booking_reference: str
    user_id: uuid.UUID
    event_id: uuid.UUID
    quantity: int
    unit_price: Decimal
    total_amount: Decimal
    booking_status: BookingStatus
    created_at: datetime
    updated_at: datetime
    event: BookingEventSummary
