import uuid
from datetime import UTC, datetime

from sqlalchemy import Select, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import (
    EventCreateRequest,
    EventSearchFilters,
    EventUpdateRequest,
)


class DuplicateEventCodeError(Exception):
    """Raised when an event code is already used by another event."""


class EventNotFoundError(Exception):
    """Raised when the requested event does not exist."""


class EventHasBookingsError(Exception):
    """Raised when attempting to delete an event referenced by bookings."""


def _upcoming_events_query() -> Select[tuple[Event]]:
    return select(Event).where(
        Event.event_date >= datetime.now(UTC),
        Event.is_active.is_(True),
    )


def _escape_like(value: str) -> str:
    """Escape SQL LIKE wildcards so user input is matched literally."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _commit_with_unique_code_check(db: Session, event_code: str) -> None:
    """Commit pending event changes and translate unique-code violations."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateEventCodeError(
            f"Event code '{event_code}' already exists.",
        ) from exc


def create_event(db: Session, payload: EventCreateRequest) -> Event:
    """Create a new event while enforcing unique event codes."""
    existing = db.scalar(select(Event).where(Event.event_code == payload.event_code))
    if existing is not None:
        raise DuplicateEventCodeError(f"Event code '{payload.event_code}' already exists.")

    event = Event(
        event_code=payload.event_code,
        name=payload.name,
        description=payload.description,
        venue=payload.venue,
        venue_address=payload.venue_address,
        city=payload.city,
        category=payload.category,
        event_date=payload.event_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        ticket_price=payload.ticket_price,
        total_seats=payload.total_seats,
        available_seats=payload.available_seats,
        image_url=payload.image_url,
    )
    db.add(event)
    _commit_with_unique_code_check(db, payload.event_code)
    db.refresh(event)
    return event


def list_upcoming_events(db: Session) -> list[Event]:
    """Return all upcoming events ordered chronologically."""
    stmt = _upcoming_events_query().order_by(Event.event_date.asc())
    return list(db.scalars(stmt).all())


def list_all_events(db: Session) -> list[Event]:
    """Return all events (upcoming, past, active, inactive) for admin management."""
    stmt = select(Event).order_by(Event.event_date.desc())
    return list(db.scalars(stmt).all())


def search_upcoming_events(db: Session, filters: EventSearchFilters) -> list[Event]:
    """Search upcoming events using optional independent or combined filters."""
    stmt = _upcoming_events_query()

    if filters.name and filters.name.strip():
        stmt = stmt.where(
            Event.name.ilike(f"%{_escape_like(filters.name.strip())}%", escape="\\"),
        )
    if filters.venue and filters.venue.strip():
        pattern = f"%{_escape_like(filters.venue.strip())}%"
        stmt = stmt.where(
            or_(
                Event.venue.ilike(pattern, escape="\\"),
                Event.city.ilike(pattern, escape="\\"),
                Event.venue_address.ilike(pattern, escape="\\"),
            ),
        )
    if filters.category and filters.category.strip():
        stmt = stmt.where(
            Event.category.ilike(f"%{_escape_like(filters.category.strip())}%", escape="\\"),
        )
    if filters.start_date is not None:
        stmt = stmt.where(Event.event_date >= filters.start_date)
    if filters.end_date is not None:
        stmt = stmt.where(Event.event_date <= filters.end_date)
    if filters.min_price is not None:
        stmt = stmt.where(Event.ticket_price >= filters.min_price)
    if filters.max_price is not None:
        stmt = stmt.where(Event.ticket_price <= filters.max_price)

    stmt = stmt.order_by(Event.event_date.asc())
    return list(db.scalars(stmt).all())


def update_event(
    db: Session,
    event_id: uuid.UUID,
    payload: EventUpdateRequest,
) -> Event:
    """Update an existing event while enforcing event code uniqueness."""
    event = db.get(Event, event_id)
    if event is None:
        raise EventNotFoundError("Event not found.")

    conflicting = db.scalar(
        select(Event).where(
            Event.event_code == payload.event_code,
            Event.id != event_id,
        ),
    )
    if conflicting is not None:
        raise DuplicateEventCodeError(f"Event code '{payload.event_code}' already exists.")

    event.event_code = payload.event_code
    event.name = payload.name
    event.description = payload.description
    event.venue = payload.venue
    event.venue_address = payload.venue_address
    event.city = payload.city
    event.category = payload.category
    event.event_date = payload.event_date
    event.start_time = payload.start_time
    event.end_time = payload.end_time
    event.ticket_price = payload.ticket_price
    event.total_seats = payload.total_seats
    event.available_seats = payload.available_seats
    event.image_url = payload.image_url

    _commit_with_unique_code_check(db, payload.event_code)
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: uuid.UUID) -> None:
    """Delete an existing event by ID if it has no associated bookings."""
    event = db.get(Event, event_id)
    if event is None:
        raise EventNotFoundError("Event not found.")

    db.delete(event)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise EventHasBookingsError(
            "Cannot delete an event that has existing bookings.",
        ) from exc


def add_event_seats(
    db: Session,
    *,
    event_id: uuid.UUID,
    seats: int,
) -> Event:
    """Atomically add seats to an existing event using row-level locking."""
    try:
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update(),
        )
        if event is None:
            raise EventNotFoundError("Event not found.")
        event.available_seats += seats
        if event.total_seats is not None:
            event.total_seats += seats
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(event)
    return event
