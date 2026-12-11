import asyncio
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import create_access_token, hash_password
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole


def _create_user_and_token(
    db_session: Session,
    *,
    email: str,
    role: UserRole = UserRole.USER,
    name: str = "Cancellation Tester",
) -> tuple[User, str]:
    user = User(
        name=name,
        email=email,
        password_hash=hash_password("StrongPass123!"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    token = create_access_token(subject=str(user.id), role=user.role.value)
    return user, token


def _seed_event(
    db_session: Session,
    *,
    event_code: str = "CAN-EVT-001",
    event_date: datetime | None = None,
    ticket_price: Decimal = Decimal("40.00"),
    available_seats: int = 10,
) -> Event:
    event = Event(
        event_code=event_code,
        name="Cancellation Test Event",
        venue="Central Hall",
        category="concert",
        event_date=event_date or (datetime.now(UTC) + timedelta(days=7)),
        ticket_price=ticket_price,
        available_seats=available_seats,
        is_active=True,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


async def _create_booking_via_api(
    client: httpx.AsyncClient,
    token: str,
    event_id: uuid.UUID,
    quantity: int,
) -> dict:
    resp = await client.post(
        "/api/bookings/",
        json={"event_id": str(event_id), "quantity": quantity},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 201
    return resp.json()


async def test_successful_cancellation_and_single_seat_restoration(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """1, 7, 8: Authenticated owner cancels CONFIRMED booking before start and restores 1 seat."""
    _, token = _create_user_and_token(db_session, email="cancel-ok@example.com")
    event = _seed_event(db_session, available_seats=10)
    booking = await _create_booking_via_api(client, token, event.id, quantity=1)

    cancel_resp = await client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert cancel_resp.status_code == 200
    data = cancel_resp.json()
    assert data["id"] == booking["id"]
    assert data["booking_status"] == "CANCELLED"
    assert data["updated_at"] >= booking["updated_at"]

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 10

    stored_booking = db_session.get(Booking, uuid.UUID(booking["id"]))
    assert stored_booking is not None
    assert stored_booking.booking_status == BookingStatus.CANCELLED


async def test_exact_restoration_of_multiple_tickets(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """9: Cancelling a multi-ticket booking restores the exact ticket count."""
    _, token = _create_user_and_token(db_session, email="cancel-multi@example.com")
    event = _seed_event(db_session, event_code="CAN-MULTI", available_seats=12)
    booking = await _create_booking_via_api(client, token, event.id, quantity=4)

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 8

    cancel_resp = await client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert cancel_resp.status_code == 200

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 12


async def test_cancel_nonexistent_booking_returns_404(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """2: Cancelling a non-existent booking ID returns 404 Not Found."""
    _, token = _create_user_and_token(db_session, email="cancel-404@example.com")

    resp = await client.post(
        f"/api/bookings/{uuid.uuid4()}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 404
    assert resp.json()["detail"] == "Booking not found."


async def test_unauthenticated_cancellation_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """3: Unauthenticated user cannot cancel a booking."""
    _, token = _create_user_and_token(db_session, email="cancel-unauth@example.com")
    event = _seed_event(db_session, event_code="CAN-UNAUTH", available_seats=5)
    booking = await _create_booking_via_api(client, token, event.id, quantity=2)

    resp = await client.post(f"/api/bookings/{booking['id']}/cancel")
    assert resp.status_code == 401

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 3


async def test_cancellation_by_different_user_or_non_owner_admin_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """4: Another USER and a non-owner ADMIN cannot cancel someone else's booking."""
    _, owner_token = _create_user_and_token(db_session, email="cancel-own@example.com")
    _, other_token = _create_user_and_token(db_session, email="cancel-other@example.com")
    _, admin_token = _create_user_and_token(
        db_session,
        email="cancel-admin@example.com",
        role=UserRole.ADMIN,
    )
    event = _seed_event(db_session, event_code="CAN-OWN", available_seats=10)
    booking = await _create_booking_via_api(client, owner_token, event.id, quantity=3)

    other_resp = await client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {other_token}"},
    )
    assert other_resp.status_code == 403

    admin_resp = await client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_resp.status_code == 403

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 7
    assert db_session.get(Booking, uuid.UUID(booking["id"])).booking_status == BookingStatus.CONFIRMED


async def test_cancel_already_cancelled_booking_returns_409(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """5: Cancelling an already-cancelled booking returns 409 and does not restore seats twice."""
    _, token = _create_user_and_token(db_session, email="cancel-twice@example.com")
    event = _seed_event(db_session, event_code="CAN-TWICE", available_seats=10)
    booking = await _create_booking_via_api(client, token, event.id, quantity=3)

    first = await client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert first.status_code == 200

    second = await client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert second.status_code == 409

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 10


async def test_cancel_after_event_start_returns_409(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """6: Booking cannot be cancelled once the event start time has passed."""
    user, token = _create_user_and_token(db_session, email="cancel-started@example.com")
    event = _seed_event(
        db_session,
        event_code="CAN-STARTED",
        event_date=datetime.now(UTC) - timedelta(minutes=1),
        available_seats=7,
    )
    booking = Booking(
        booking_reference="BKG-STARTED1",
        user_id=user.id,
        event_id=event.id,
        quantity=3,
        unit_price=Decimal("40.00"),
        total_amount=Decimal("120.00"),
        booking_status=BookingStatus.CONFIRMED,
    )
    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    resp = await client.post(
        f"/api/bookings/{booking.id}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 409

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 7
    assert db_session.get(Booking, booking.id).booking_status == BookingStatus.CONFIRMED


async def test_booking_history_and_original_price_preserved_after_cancellation(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """10, 11: Cancelled booking stays in history with original quantity and price snapshot."""
    _, token = _create_user_and_token(db_session, email="cancel-hist@example.com")
    event = _seed_event(
        db_session,
        event_code="CAN-HIST",
        ticket_price=Decimal("65.50"),
        available_seats=10,
    )
    booking = await _create_booking_via_api(client, token, event.id, quantity=2)

    cancel_resp = await client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert cancel_resp.status_code == 200

    history_resp = await client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert history_resp.status_code == 200
    history = history_resp.json()
    assert len(history) == 1
    item = history[0]
    assert item["id"] == booking["id"]
    assert item["booking_reference"] == booking["booking_reference"]
    assert item["booking_status"] == "CANCELLED"
    assert item["quantity"] == 2
    assert Decimal(str(item["unit_price"])) == Decimal("65.50")
    assert Decimal(str(item["total_amount"])) == Decimal("131.00")


def test_cancellation_transaction_rolls_back_on_commit_failure(
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """12: Failure during commit rolls back both status change and seat restoration."""
    from app.services.booking_service import cancel_booking, create_booking

    user, _ = _create_user_and_token(db_session, email="cancel-rb@example.com")
    event = _seed_event(db_session, event_code="CAN-RB", available_seats=10)
    booking = create_booking(db_session, user_id=user.id, event_id=event.id, quantity=4)

    original_commit = db_session.commit

    def failing_commit() -> None:
        raise RuntimeError("Simulated commit failure during cancellation")

    monkeypatch.setattr(db_session, "commit", failing_commit)
    with pytest.raises(RuntimeError, match="Simulated commit failure"):
        cancel_booking(db_session, booking_id=booking.id, user_id=user.id)

    monkeypatch.setattr(db_session, "commit", original_commit)
    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 6
    assert db_session.get(Booking, booking.id).booking_status == BookingStatus.CONFIRMED


def test_concurrent_cancellations_restore_inventory_once(
    test_engine,
    db_session: Session,
) -> None:
    """13: Simultaneous cancellation attempts with Barrier allow only one cancellation."""
    from app.services.booking_service import (
        BookingAlreadyCancelledError,
        cancel_booking,
        create_booking,
    )

    user, _ = _create_user_and_token(db_session, email="conc-cancel@example.com")
    event = _seed_event(db_session, event_code="CAN-CONC-DB", available_seats=10)
    booking = create_booking(db_session, user_id=user.id, event_id=event.id, quantity=3)

    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    barrier = threading.Barrier(2)

    def attempt_cancel() -> str:
        with session_factory() as session:
            barrier.wait(timeout=5)
            try:
                cancel_booking(session, booking_id=booking.id, user_id=user.id)
                return "cancelled"
            except BookingAlreadyCancelledError:
                return "already_cancelled"

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: attempt_cancel(), range(2)))

    assert results.count("cancelled") == 1
    assert results.count("already_cancelled") == 1

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 10
    assert db_session.get(Booking, booking.id).booking_status == BookingStatus.CANCELLED


async def test_concurrent_http_cancellations_prevent_double_restoration(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """13 (HTTP): Concurrent POST /api/bookings/{id}/cancel requests return one 200 and one 409."""
    _, token = _create_user_and_token(db_session, email="conc-cancel-http@example.com")
    event = _seed_event(db_session, event_code="CAN-CONC-HTTP", available_seats=10)
    booking = await _create_booking_via_api(client, token, event.id, quantity=3)

    responses = await asyncio.gather(
        client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers={"Authorization": f"Bearer {token}"},
        ),
        client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers={"Authorization": f"Bearer {token}"},
        ),
    )
    statuses = sorted(r.status_code for r in responses)
    assert statuses == [200, 409]

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 10


def test_concurrent_booking_and_cancellation_preserve_capacity_invariant(
    test_engine,
    db_session: Session,
) -> None:
    """14, 15: Simultaneous bookings and cancellations conserve seats and never exceed capacity."""
    from app.services.booking_service import (
        InsufficientSeatsError,
        cancel_booking,
        create_booking,
    )

    initial_capacity = 6
    event = _seed_event(
        db_session,
        event_code="CAN-MIXED-CONC",
        available_seats=initial_capacity,
    )

    cancellable_bookings: list[tuple[uuid.UUID, uuid.UUID]] = []
    for i in range(2):
        user, _ = _create_user_and_token(db_session, email=f"mix-cancel-{i}@example.com")
        b = create_booking(db_session, user_id=user.id, event_id=event.id, quantity=2)
        cancellable_bookings.append((b.id, user.id))

    buyers = [
        _create_user_and_token(db_session, email=f"mix-buy-{i}@example.com")[0].id
        for i in range(4)
    ]

    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    total_workers = len(cancellable_bookings) + len(buyers)
    barrier = threading.Barrier(total_workers)

    def run_cancel(booking_id: uuid.UUID, user_id: uuid.UUID) -> str:
        with session_factory() as session:
            barrier.wait(timeout=5)
            cancel_booking(session, booking_id=booking_id, user_id=user_id)
            return "cancelled"

    def run_book(user_id: uuid.UUID) -> str:
        with session_factory() as session:
            barrier.wait(timeout=5)
            try:
                create_booking(session, user_id=user_id, event_id=event.id, quantity=2)
                return "booked"
            except InsufficientSeatsError:
                return "sold_out"

    with ThreadPoolExecutor(max_workers=total_workers) as pool:
        futures = [
            *(pool.submit(run_cancel, b_id, u_id) for b_id, u_id in cancellable_bookings),
            *(pool.submit(run_book, u_id) for u_id in buyers),
        ]
        outcomes = [f.result() for f in futures]

    assert outcomes.count("cancelled") == 2

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert 0 <= refreshed_event.available_seats <= initial_capacity

    confirmed_bookings = db_session.scalars(
        select(Booking).where(
            Booking.event_id == event.id,
            Booking.booking_status == BookingStatus.CONFIRMED,
        )
    ).all()
    confirmed_tickets = sum(b.quantity for b in confirmed_bookings)
    assert confirmed_tickets + refreshed_event.available_seats == initial_capacity
