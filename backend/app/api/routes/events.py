import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.api.routes.bookings import create_booking_or_raise_http
from app.core.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.schemas.booking import BookingResponse, EventAddSeatsRequest, EventBookRequest
from app.schemas.event import (
    EventCreateRequest,
    EventImageUploadResponse,
    EventResponse,
    EventSearchFilters,
    EventUpdateRequest,
)
from app.services.event_service import (
    DuplicateEventCodeError,
    EventHasBookingsError,
    EventNotFoundError,
    add_event_seats,
    create_event,
    delete_event,
    list_all_events,
    list_upcoming_events,
    search_upcoming_events,
    update_event,
)
from app.services.upload_service import (
    ImageTooLargeError,
    InvalidImageError,
    save_event_poster,
)

router = APIRouter(prefix="/events", tags=["events"])


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event_endpoint(
    payload: EventCreateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Event:
    """Create a new event (Admin only)."""
    try:
        return create_event(db, payload)
    except DuplicateEventCodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.get(
    "",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def list_events_endpoint(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Event]:
    """List all upcoming events (Authenticated users)."""
    return list_upcoming_events(db)


@router.get(
    "/search",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def search_events_endpoint(
    filters: Annotated[EventSearchFilters, Query()],
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Event]:
    """Search upcoming events by name, venue, category, date range, and price range."""
    return search_upcoming_events(db, filters)


@router.get(
    "/admin",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def list_all_events_admin_endpoint(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> list[Event]:
    """List all events including past and inactive events (Admin only)."""
    return list_all_events(db)


@router.post(
    "/upload-image",
    response_model=EventImageUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_event_image_endpoint(
    file: UploadFile = File(...),
    _: User = Depends(require_admin),
) -> EventImageUploadResponse:
    """Upload a validated JPG, PNG, or WebP poster image for an event (Admin only)."""
    try:
        image_url = await save_event_poster(file)
    except ImageTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    return EventImageUploadResponse(image_url=image_url)


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def update_event_endpoint(
    event_id: uuid.UUID,
    payload: EventUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Event:
    """Update an existing event (Admin only)."""
    try:
        return update_event(db, event_id, payload)
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except DuplicateEventCodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_event_endpoint(
    event_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Response:
    """Delete an existing event (Admin only)."""
    try:
        delete_event(db, event_id)
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except EventHasBookingsError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets_endpoint(
    event_id: uuid.UUID,
    payload: EventBookRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    """Book tickets for a specific event (Authenticated users)."""
    return create_booking_or_raise_http(
        db,
        user_id=current_user.id,
        event_id=event_id,
        quantity=payload.tickets,
    )


@router.post(
    "/{event_id}/add-seats",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def add_event_seats_endpoint(
    event_id: uuid.UUID,
    payload: EventAddSeatsRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Event:
    """Add seat capacity to an event (Admin only)."""
    try:
        return add_event_seats(db, event_id=event_id, seats=payload.seats)
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
