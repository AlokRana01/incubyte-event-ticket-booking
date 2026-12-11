import secrets
import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole
from app.services.event_service import EventNotFoundError

MAX_REFERENCE_GENERATION_ATTEMPTS = 5


class EventNotBookableError(Exception):
    """Raised when an event is inactive, cancelled, or in the past."""


class InsufficientSeatsError(Exception):
    """Raised when requested ticket quantity exceeds available seats."""


class InvalidBookingQuantityError(Exception):
    """Raised when ticket quantity is invalid."""


class BookingNotFoundError(Exception):
    """Raised when the requested booking does not exist."""


class BookingAccessDeniedError(Exception):
    """Raised when a user tries to access another user's booking."""


def _generate_booking_reference() -> str:
    """Generate a unique human-readable booking reference."""
    return f"BKG-{secrets.token_hex(6).upper()}"


def create_booking(
    db: Session,
    *,
    user_id: uuid.UUID,
    event_id: uuid.UUID,
    quantity: int,
) -> Booking:
    """Atomically reserve event seats and create a confirmed booking.

    Uses PostgreSQL row-level locking (SELECT ... FOR UPDATE) on the target
    event row so concurrent booking requests serialize safely and never
    oversell available capacity.
    """
    if quantity <= 0:
        raise InvalidBookingQuantityError("Ticket quantity must be at least 1.")

    try:
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update(),
        )
        if event is None:
            raise EventNotFoundError("Event not found.")
        if not event.is_active:
            raise EventNotBookableError("Event is inactive or cancelled.")
        if event.event_date <= datetime.now(UTC):
            raise EventNotBookableError("Past events cannot be booked.")
        if event.available_seats < quantity:
            raise InsufficientSeatsError("Insufficient seats available for this event.")

        unit_price = Decimal(event.ticket_price)
        total_amount = (unit_price * quantity).quantize(Decimal("0.01"))

        event.available_seats -= quantity

        booking: Booking | None = None
        for _ in range(MAX_REFERENCE_GENERATION_ATTEMPTS):
            candidate = Booking(
                booking_reference=_generate_booking_reference(),
                user_id=user_id,
                event_id=event.id,
                quantity=quantity,
                unit_price=unit_price,
                total_amount=total_amount,
                booking_status=BookingStatus.CONFIRMED,
            )
            try:
                with db.begin_nested():
                    db.add(candidate)
                    db.flush()
                booking = candidate
                break
            except IntegrityError as exc:
                if "ix_bookings_booking_reference" not in str(exc.orig):
                    raise

        if booking is None:
            raise RuntimeError("Failed to generate a unique booking reference.")

        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    return booking


def list_user_bookings(db: Session, *, user_id: uuid.UUID) -> list[Booking]:
    """Return bookings belonging to the given user, newest first."""
    stmt = (
        select(Booking)
        .where(Booking.user_id == user_id)
        .order_by(Booking.created_at.desc())
    )
    return list(db.scalars(stmt).all())


def get_booking_for_caller(
    db: Session,
    *,
    booking_id: uuid.UUID,
    caller: User,
) -> Booking:
    """Retrieve a booking while enforcing owner or admin authorization."""
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise BookingNotFoundError("Booking not found.")
    if booking.user_id != caller.id and caller.role != UserRole.ADMIN:
        raise BookingAccessDeniedError("You do not have permission to access this booking.")
    return booking
