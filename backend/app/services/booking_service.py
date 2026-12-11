import secrets
import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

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


class BookingAlreadyCancelledError(Exception):
    """Raised when attempting to cancel a booking that is already cancelled."""


class BookingCancellationNotAllowedError(Exception):
    """Raised when a booking cannot be cancelled due to event timing rules."""


def _generate_booking_reference() -> str:
    """Generate a unique human-readable booking reference."""
    return f"BKG-{secrets.token_hex(6).upper()}"


def _load_booking_with_event(db: Session, booking_id: uuid.UUID) -> Booking | None:
    """Fetch a booking along with its linked event metadata."""
    return db.scalar(
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.id == booking_id),
    )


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

    loaded = _load_booking_with_event(db, booking.id)
    return loaded if loaded is not None else booking


def list_user_bookings(db: Session, *, user_id: uuid.UUID) -> list[Booking]:
    """Return bookings belonging to the given user, newest first."""
    stmt = (
        select(Booking)
        .options(joinedload(Booking.event))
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
    booking = _load_booking_with_event(db, booking_id)
    if booking is None:
        raise BookingNotFoundError("Booking not found.")
    if booking.user_id != caller.id and caller.role != UserRole.ADMIN:
        raise BookingAccessDeniedError("You do not have permission to access this booking.")
    return booking


def cancel_booking(
    db: Session,
    *,
    booking_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Booking:
    """Atomically cancel a confirmed booking and restore event seat inventory.

    Acquires PostgreSQL row-level locks in the canonical order (events -> bookings)
    consistent with create_booking to prevent deadlocks and double restoration.
    """
    try:
        event_id = db.scalar(select(Booking.event_id).where(Booking.id == booking_id))
        if event_id is None:
            raise BookingNotFoundError("Booking not found.")

        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update(),
        )
        booking = db.scalar(
            select(Booking).where(Booking.id == booking_id).with_for_update(),
        )
        if event is None or booking is None:
            raise BookingNotFoundError("Booking not found.")

        if booking.user_id != user_id:
            raise BookingAccessDeniedError("You can only cancel your own bookings.")
        if booking.booking_status == BookingStatus.CANCELLED:
            raise BookingAlreadyCancelledError("Booking is already cancelled.")
        if event.event_date <= datetime.now(UTC):
            raise BookingCancellationNotAllowedError(
                "Cannot cancel a booking after the event has started.",
            )

        booking.booking_status = BookingStatus.CANCELLED
        event.available_seats += booking.quantity
        db.commit()
    except Exception:
        db.rollback()
        raise

    loaded = _load_booking_with_event(db, booking.id)
    return loaded if loaded is not None else booking
