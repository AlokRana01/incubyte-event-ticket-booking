import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.database import get_db
from app.models.event import Event
from app.models.user import User
from app.schemas.event import (
    EventCreateRequest,
    EventResponse,
    EventSearchFilters,
    EventUpdateRequest,
)
from app.services.event_service import (
    DuplicateEventCodeError,
    EventNotFoundError,
    create_event,
    delete_event,
    list_upcoming_events,
    search_upcoming_events,
    update_event,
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
    return Response(status_code=status.HTTP_204_NO_CONTENT)
