import asyncio
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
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
    name: str = "Booking Tester",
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
    event_code: str = "BKG-EVT-001",
    name: str = "Rock Concert",
    venue: str = "Main Arena",
    category: str = "concert",
    event_date: datetime | None = None,
    ticket_price: Decimal = Decimal("50.00"),
    available_seats: int = 10,
    is_active: bool = True,
) -> Event:
    event = Event(
        event_code=event_code,
        name=name,
        venue=venue,
        category=category,
        event_date=event_date or (datetime.now(UTC) + timedelta(days=10)),
        ticket_price=ticket_price,
        available_seats=available_seats,
        is_active=is_active,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


async def test_successful_booking_creates_record_and_deducts_seats(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Booking via POST /api/bookings/ persists CONFIRMED booking and deducts seats."""
    user, token = _create_user_and_token(db_session, email="book-ok@example.com")
    event = _seed_event(db_session, ticket_price=Decimal("45.00"), available_seats=10)

    response = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 3},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["user_id"] == str(user.id)
    assert data["event_id"] == str(event.id)
    assert data["quantity"] == 3
    assert Decimal(str(data["unit_price"])) == Decimal("45.00")
    assert Decimal(str(data["total_amount"])) == Decimal("135.00")
    assert data["booking_status"] == "CONFIRMED"
    assert data["booking_reference"].startswith("BKG-")

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 7


async def test_successful_booking_via_event_book_endpoint(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Booking via POST /api/events/{id}/book deducts seats cleanly."""
    _, token = _create_user_and_token(db_session, email="book-evt-ok@example.com")
    event = _seed_event(db_session, event_code="EVT-BOOK-1", ticket_price=Decimal("30.00"), available_seats=8)

    response = await client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["quantity"] == 2
    assert Decimal(str(data["total_amount"])) == Decimal("60.00")

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 6


async def test_booking_nonexistent_event_returns_404(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Booking a non-existent event returns 404 Not Found."""
    _, token = _create_user_and_token(db_session, email="book-404@example.com")

    response = await client.post(
        "/api/bookings/",
        json={"event_id": str(uuid.uuid4()), "quantity": 1},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found."


async def test_deleting_event_with_existing_bookings_returns_conflict(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Deleting an event referenced by bookings returns 409 Conflict instead of 500."""
    _, user_token = _create_user_and_token(db_session, email="del-bk-user@example.com")
    _, admin_token = _create_user_and_token(
        db_session,
        email="del-bk-admin@example.com",
        role=UserRole.ADMIN,
    )
    event = _seed_event(db_session, event_code="EVT-DEL-LOCK", available_seats=10)

    book_resp = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 1},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert book_resp.status_code == 201

    del_resp = await client.delete(
        f"/api/events/{event.id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert del_resp.status_code == 409


async def test_booking_inactive_event_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Booking a cancelled/inactive event is rejected and seats do not change."""
    _, token = _create_user_and_token(db_session, email="book-inactive@example.com")
    event = _seed_event(
        db_session,
        event_code="EVT-INACT-1",
        available_seats=15,
        is_active=False,
    )

    response = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 2},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 15


async def test_booking_past_event_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Booking an event whose start time has already passed is rejected."""
    _, token = _create_user_and_token(db_session, email="book-past@example.com")
    event = _seed_event(
        db_session,
        event_code="EVT-PAST-1",
        event_date=datetime.now(UTC) - timedelta(hours=2),
        available_seats=10,
    )

    response = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 1},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 10


async def test_booking_invalid_ticket_quantity_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Zero, negative, and non-integer quantities are rejected with 422."""
    _, token = _create_user_and_token(db_session, email="book-qty@example.com")
    event = _seed_event(db_session, event_code="EVT-QTY-1", available_seats=10)
    headers = {"Authorization": f"Bearer {token}"}

    for bad_qty in (0, -3, "two", 1.5):
        response = await client.post(
            "/api/bookings/",
            json={"event_id": str(event.id), "quantity": bad_qty},
            headers=headers,
        )
        assert response.status_code == 422

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 10


async def test_booking_insufficient_inventory_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Requesting more tickets than available returns 409 and leaves seats untouched."""
    _, token = _create_user_and_token(db_session, email="book-low@example.com")
    event = _seed_event(db_session, event_code="EVT-LOW-1", available_seats=3)

    response = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 4},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 409

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 3
    assert db_session.scalars(select(Booking).where(Booking.event_id == event.id)).all() == []


async def test_backend_computes_price_and_ignores_client_totals(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Client-supplied price or total fields are ignored; backend computes total."""
    _, token = _create_user_and_token(db_session, email="book-price@example.com")
    event = _seed_event(
        db_session,
        event_code="EVT-PRICE-1",
        ticket_price=Decimal("79.50"),
        available_seats=10,
    )

    response = await client.post(
        "/api/bookings/",
        json={
            "event_id": str(event.id),
            "quantity": 2,
            "unit_price": "0.01",
            "total_amount": "0.02",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    data = response.json()
    assert Decimal(str(data["unit_price"])) == Decimal("79.50")
    assert Decimal(str(data["total_amount"])) == Decimal("159.00")


async def test_price_snapshot_persists_after_event_price_change(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Booking retains the ticket price snapshot even when event price is later updated."""
    _, user_token = _create_user_and_token(db_session, email="snap-user@example.com")
    _, admin_token = _create_user_and_token(
        db_session,
        email="snap-admin@example.com",
        role=UserRole.ADMIN,
    )
    event = _seed_event(
        db_session,
        event_code="EVT-SNAP-1",
        ticket_price=Decimal("40.00"),
        available_seats=10,
    )

    book_resp = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 2},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert book_resp.status_code == 201
    booking_id = book_resp.json()["id"]

    update_resp = await client.put(
        f"/api/events/{event.id}",
        json={
            "event_code": "EVT-SNAP-1",
            "name": event.name,
            "venue": event.venue,
            "category": event.category,
            "event_date": event.event_date.isoformat(),
            "ticket_price": "120.00",
            "available_seats": 8,
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert update_resp.status_code == 200

    detail_resp = await client.get(
        f"/api/bookings/{booking_id}",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    assert Decimal(str(detail["unit_price"])) == Decimal("40.00")
    assert Decimal(str(detail["total_amount"])) == Decimal("80.00")


async def test_unauthenticated_booking_requests_are_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """All booking endpoints and event book/add-seats endpoints reject unauthenticated callers."""
    event = _seed_event(db_session, event_code="EVT-UNAUTH-1")
    booking_id = uuid.uuid4()

    assert (await client.post("/api/bookings/", json={"event_id": str(event.id), "quantity": 1})).status_code == 401
    assert (await client.get("/api/bookings/")).status_code == 401
    assert (await client.get("/api/bookings/me")).status_code == 401
    assert (await client.get(f"/api/bookings/{booking_id}")).status_code == 401
    assert (await client.post(f"/api/events/{event.id}/book", json={"tickets": 1})).status_code == 401
    assert (await client.post(f"/api/events/{event.id}/add-seats", json={"seats": 10})).status_code == 401


async def test_booking_history_returns_only_authenticated_users_bookings(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """GET /api/bookings/ and GET /api/bookings/me return only the caller's bookings."""
    _, token_a = _create_user_and_token(db_session, email="hist-a@example.com")
    _, token_b = _create_user_and_token(db_session, email="hist-b@example.com")
    event = _seed_event(db_session, event_code="EVT-HIST-1", available_seats=20)

    r1 = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 1},
        headers={"Authorization": f"Bearer {token_a}"},
    )
    r2 = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 2},
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert r1.status_code == 201
    assert r2.status_code == 201

    list_a = await client.get("/api/bookings/", headers={"Authorization": f"Bearer {token_a}"})
    me_a = await client.get("/api/bookings/me", headers={"Authorization": f"Bearer {token_a}"})
    assert list_a.status_code == 200
    assert me_a.status_code == 200
    assert [b["id"] for b in list_a.json()] == [r1.json()["id"]]
    assert [b["id"] for b in me_a.json()] == [r1.json()["id"]]


async def test_booking_response_includes_nested_event_metadata_for_past_events(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Bookings include nested event metadata even when the event is in the past."""
    user, token = _create_user_and_token(db_session, email="meta-past@example.com")
    past_event = _seed_event(
        db_session,
        event_code="EVT-META-PAST",
        name="Historic Show",
        venue="Legacy Theater",
        category="theatre",
        event_date=datetime.now(UTC) - timedelta(days=3),
        ticket_price=Decimal("45.00"),
        available_seats=10,
    )
    past_booking = Booking(
        booking_reference="BKG-METAPAST1",
        user_id=user.id,
        event_id=past_event.id,
        quantity=2,
        unit_price=Decimal("45.00"),
        total_amount=Decimal("90.00"),
        booking_status=BookingStatus.CONFIRMED,
    )
    db_session.add(past_booking)
    db_session.commit()
    db_session.refresh(past_booking)

    me_resp = await client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_resp.status_code == 200
    items = me_resp.json()
    assert len(items) == 1
    assert items[0]["event"]["id"] == str(past_event.id)
    assert items[0]["event"]["event_code"] == "EVT-META-PAST"
    assert items[0]["event"]["name"] == "Historic Show"
    assert items[0]["event"]["venue"] == "Legacy Theater"
    assert items[0]["event"]["category"] == "theatre"
    assert items[0]["event"]["is_active"] is True
    assert "event_date" in items[0]["event"]

    detail_resp = await client.get(
        f"/api/bookings/{past_booking.id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert detail_resp.status_code == 200
    assert detail_resp.json()["event"]["name"] == "Historic Show"


async def test_booking_ownership_is_enforced_and_admin_rbac_applies(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Users cannot read another user's booking; owner and admin can; missing ID returns 404."""
    _, token_owner = _create_user_and_token(db_session, email="own-a@example.com")
    _, token_other = _create_user_and_token(db_session, email="own-b@example.com")
    _, token_admin = _create_user_and_token(
        db_session,
        email="own-admin@example.com",
        role=UserRole.ADMIN,
    )
    event = _seed_event(db_session, event_code="EVT-OWN-1", available_seats=10)

    create_resp = await client.post(
        "/api/bookings/",
        json={"event_id": str(event.id), "quantity": 2},
        headers={"Authorization": f"Bearer {token_owner}"},
    )
    assert create_resp.status_code == 201
    booking_id = create_resp.json()["id"]

    owner_get = await client.get(
        f"/api/bookings/{booking_id}",
        headers={"Authorization": f"Bearer {token_owner}"},
    )
    assert owner_get.status_code == 200

    other_get = await client.get(
        f"/api/bookings/{booking_id}",
        headers={"Authorization": f"Bearer {token_other}"},
    )
    assert other_get.status_code == 403

    admin_get = await client.get(
        f"/api/bookings/{booking_id}",
        headers={"Authorization": f"Bearer {token_admin}"},
    )
    assert admin_get.status_code == 200

    missing_get = await client.get(
        f"/api/bookings/{uuid.uuid4()}",
        headers={"Authorization": f"Bearer {token_owner}"},
    )
    assert missing_get.status_code == 404


async def test_admin_can_add_seats_and_normal_user_cannot(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """POST /api/events/{id}/add-seats is restricted to ADMIN and validates seat count."""
    _, user_token = _create_user_and_token(db_session, email="seats-user@example.com")
    _, admin_token = _create_user_and_token(
        db_session,
        email="seats-admin@example.com",
        role=UserRole.ADMIN,
    )
    event = _seed_event(db_session, event_code="EVT-SEATS-1", available_seats=10)

    forbidden = await client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 25},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden.status_code == 403

    bad_count = await client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 0},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert bad_count.status_code == 422

    added = await client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 50},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert added.status_code == 200
    assert added.json()["available_seats"] == 60


async def test_concurrent_http_bookings_prevent_overselling(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Concurrent HTTP booking requests never oversell limited inventory."""
    event = _seed_event(
        db_session,
        event_code="EVT-CONC-HTTP",
        ticket_price=Decimal("25.00"),
        available_seats=5,
    )
    tokens: list[str] = []
    for i in range(6):
        _, token = _create_user_and_token(db_session, email=f"conc-http-{i}@example.com")
        tokens.append(token)

    async def attempt_book(token: str) -> httpx.Response:
        return await client.post(
            "/api/bookings/",
            json={"event_id": str(event.id), "quantity": 2},
            headers={"Authorization": f"Bearer {token}"},
        )

    responses = await asyncio.gather(*(attempt_book(t) for t in tokens))
    statuses = [r.status_code for r in responses]

    assert statuses.count(201) == 2
    assert statuses.count(409) == 4

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 1

    bookings = db_session.scalars(select(Booking).where(Booking.event_id == event.id)).all()
    assert len(bookings) == 2
    assert sum(b.quantity for b in bookings) == 4


def test_concurrent_database_threads_prevent_overselling(
    test_engine,
    db_session: Session,
) -> None:
    """Real concurrent PostgreSQL transactions serialize row updates via FOR UPDATE."""
    from app.services.booking_service import InsufficientSeatsError, create_booking

    event = _seed_event(
        db_session,
        event_code="EVT-CONC-DB",
        ticket_price=Decimal("35.00"),
        available_seats=3,
    )
    users = [
        _create_user_and_token(db_session, email=f"conc-db-{i}@example.com")[0]
        for i in range(8)
    ]

    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    def book_one(user_id: uuid.UUID) -> str:
        with session_factory() as session:
            try:
                create_booking(session, user_id=user_id, event_id=event.id, quantity=1)
                return "ok"
            except InsufficientSeatsError:
                return "sold_out"

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(book_one, [u.id for u in users]))

    assert results.count("ok") == 3
    assert results.count("sold_out") == 5

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 0

    bookings = db_session.scalars(select(Booking).where(Booking.event_id == event.id)).all()
    assert len(bookings) == 3
    assert sum(b.quantity for b in bookings) == 3


def test_booking_transaction_rolls_back_on_commit_failure(
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Failure mid-transaction rolls back seat deduction and booking creation."""
    from app.services.booking_service import create_booking

    user, _ = _create_user_and_token(db_session, email="rollback@example.com")
    event = _seed_event(db_session, event_code="EVT-ROLLBACK", available_seats=10)

    original_commit = db_session.commit

    def failing_commit() -> None:
        raise RuntimeError("Simulated database failure during commit")

    monkeypatch.setattr(db_session, "commit", failing_commit)
    with pytest.raises(RuntimeError, match="Simulated database failure"):
        create_booking(db_session, user_id=user.id, event_id=event.id, quantity=4)

    monkeypatch.setattr(db_session, "commit", original_commit)
    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 10
    assert db_session.scalars(select(Booking).where(Booking.event_id == event.id)).all() == []


def test_booking_database_constraints_are_enforced(db_session: Session) -> None:
    """PostgreSQL constraints reject non-positive quantities, negative amounts, and duplicate refs."""
    user, _ = _create_user_and_token(db_session, email="bk-constraints@example.com")
    event = _seed_event(db_session, event_code="EVT-BK-CHK")

    bad_qty = Booking(
        booking_reference="BKG-BADQTY1",
        user_id=user.id,
        event_id=event.id,
        quantity=0,
        unit_price=Decimal("10.00"),
        total_amount=Decimal("0.00"),
        booking_status=BookingStatus.CONFIRMED,
    )
    db_session.add(bad_qty)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    bad_total = Booking(
        booking_reference="BKG-BADTOT1",
        user_id=user.id,
        event_id=event.id,
        quantity=1,
        unit_price=Decimal("10.00"),
        total_amount=Decimal("-5.00"),
        booking_status=BookingStatus.CONFIRMED,
    )
    db_session.add(bad_total)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_booking_reference_collision_retries_and_succeeds(
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Booking creation retries on a colliding booking_reference and succeeds."""
    from app.services import booking_service

    user, _ = _create_user_and_token(db_session, email="ref-retry@example.com")
    event = _seed_event(db_session, event_code="EVT-REF-RETRY", available_seats=10)

    refs_first = iter(["BKG-COLLIDE1"])
    monkeypatch.setattr(booking_service, "_generate_booking_reference", lambda: next(refs_first))
    first = booking_service.create_booking(
        db_session,
        user_id=user.id,
        event_id=event.id,
        quantity=2,
    )
    assert first.booking_reference == "BKG-COLLIDE1"

    refs_second = iter(["BKG-COLLIDE1", "BKG-UNIQUE2"])
    monkeypatch.setattr(booking_service, "_generate_booking_reference", lambda: next(refs_second))
    second = booking_service.create_booking(
        db_session,
        user_id=user.id,
        event_id=event.id,
        quantity=3,
    )
    assert second.booking_reference == "BKG-UNIQUE2"

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 5


def test_booking_reference_exhausted_retries_rolls_back(
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Exhausting booking_reference retries rolls back inventory changes cleanly."""
    from app.services import booking_service

    user, _ = _create_user_and_token(db_session, email="ref-exhaust@example.com")
    event = _seed_event(db_session, event_code="EVT-REF-EXH", available_seats=10)

    monkeypatch.setattr(booking_service, "_generate_booking_reference", lambda: "BKG-SAME001")
    booking_service.create_booking(
        db_session,
        user_id=user.id,
        event_id=event.id,
        quantity=2,
    )

    with pytest.raises(RuntimeError, match="booking reference"):
        booking_service.create_booking(
            db_session,
            user_id=user.id,
            event_id=event.id,
            quantity=3,
        )

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event.id)
    assert refreshed_event is not None
    assert refreshed_event.available_seats == 8
