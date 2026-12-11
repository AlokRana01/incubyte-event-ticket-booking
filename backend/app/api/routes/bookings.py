import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.booking import Booking
from app.models.user import User
from app.schemas.booking import BookingCreateRequest, BookingResponse
from app.services.booking_service import (
    BookingAccessDeniedError,
    BookingAlreadyCancelledError,
    BookingCancellationNotAllowedError,
    BookingNotFoundError,
    EventNotBookableError,
    InsufficientSeatsError,
    InvalidBookingQuantityError,
    cancel_booking,
    create_booking,
    get_booking_for_caller,
    list_user_bookings,
)
from app.services.event_service import EventNotFoundError

router = APIRouter(prefix="/bookings", tags=["bookings"])


def create_booking_or_raise_http(
    db: Session,
    *,
    user_id: uuid.UUID,
    event_id: uuid.UUID,
    quantity: int,
) -> Booking:
    """Execute booking creation and map domain errors to HTTP exceptions."""
    try:
        return create_booking(
            db,
            user_id=user_id,
            event_id=event_id,
            quantity=quantity,
        )
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except (EventNotBookableError, InvalidBookingQuantityError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except InsufficientSeatsError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.post(
    "/",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
@router.post(
    "",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
def create_booking_endpoint(
    payload: BookingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    """Create a ticket booking for the authenticated user."""
    return create_booking_or_raise_http(
        db,
        user_id=current_user.id,
        event_id=payload.event_id,
        quantity=payload.quantity,
    )


@router.get(
    "/me",
    response_model=list[BookingResponse],
    status_code=status.HTTP_200_OK,
)
def list_my_bookings_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Booking]:
    """List the authenticated user's booking history."""
    return list_user_bookings(db, user_id=current_user.id)


@router.get(
    "/",
    response_model=list[BookingResponse],
    status_code=status.HTTP_200_OK,
)
@router.get(
    "",
    response_model=list[BookingResponse],
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
def list_bookings_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Booking]:
    """List the authenticated user's own bookings."""
    return list_user_bookings(db, user_id=current_user.id)


@router.get(
    "/{booking_id}",
    response_model=BookingResponse,
    status_code=status.HTTP_200_OK,
)
def get_booking_detail_endpoint(
    booking_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    """Retrieve a single booking belonging to the caller (or any booking for ADMIN)."""
    try:
        return get_booking_for_caller(
            db,
            booking_id=booking_id,
            caller=current_user,
        )
    except BookingNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except BookingAccessDeniedError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc


@router.post(
    "/{booking_id}/cancel",
    response_model=BookingResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_booking_endpoint(
    booking_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    """Cancel the authenticated user's own booking and restore event inventory."""
    try:
        return cancel_booking(
            db,
            booking_id=booking_id,
            user_id=current_user.id,
        )
    except BookingNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except BookingAccessDeniedError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except (BookingAlreadyCancelledError, BookingCancellationNotAllowedError) as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
