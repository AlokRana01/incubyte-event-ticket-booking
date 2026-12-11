import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password
from app.models.event import Event
from app.models.user import User, UserRole


def _create_user_and_token(
    db_session: Session,
    *,
    email: str,
    role: UserRole,
    name: str = "Test User",
) -> str:
    user = User(
        name=name,
        email=email,
        password_hash=hash_password("StrongPass123!"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return create_access_token(subject=str(user.id), role=user.role.value)


def _future_iso(days: int = 10, hours: int = 0) -> str:
    return (datetime.now(UTC) + timedelta(days=days, hours=hours)).isoformat()


def _event_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "event_code": "EVT-2026-001",
        "name": "PyCon India 2026",
        "venue": "Bengaluru Convention Center",
        "category": "conference",
        "event_date": _future_iso(days=15),
        "ticket_price": "49.99",
        "available_seats": 150,
    }
    payload.update(overrides)
    return payload


def _seed_event(
    db_session: Session,
    *,
    event_code: str,
    name: str,
    venue: str,
    category: str,
    event_date: datetime,
    ticket_price: Decimal,
    available_seats: int = 100,
) -> Event:
    event = Event(
        event_code=event_code,
        name=name,
        venue=venue,
        category=category,
        event_date=event_date,
        ticket_price=ticket_price,
        available_seats=available_seats,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


async def test_admin_creates_event_successfully(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """1. Admin successfully creates an event."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-create@example.com",
        role=UserRole.ADMIN,
    )
    payload = _event_payload()

    response = await client.post(
        "/api/events",
        json=payload,
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["event_code"] == "EVT-2026-001"
    assert data["name"] == "PyCon India 2026"
    assert data["venue"] == "Bengaluru Convention Center"
    assert data["category"] == "conference"
    assert Decimal(str(data["ticket_price"])) == Decimal("49.99")
    assert data["available_seats"] == 150
    assert "id" in data
    assert "created_at" in data
    assert "updated_at" in data

    persisted = db_session.scalar(select(Event).where(Event.event_code == "EVT-2026-001"))
    assert persisted is not None
    assert persisted.name == "PyCon India 2026"


async def test_normal_user_cannot_create_event(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """2. Normal USER cannot create an event."""
    user_token = _create_user_and_token(
        db_session,
        email="user-create@example.com",
        role=UserRole.USER,
    )

    response = await client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-USER-01"),
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 403


async def test_unauthenticated_user_cannot_create_event(
    client: httpx.AsyncClient,
) -> None:
    """3. Unauthenticated request cannot create an event."""
    response = await client.post("/api/events", json=_event_payload(event_code="EVT-ANON-01"))
    assert response.status_code == 401


async def test_duplicate_event_code_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """4. Duplicate event code on creation is rejected with 409 Conflict."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-dup@example.com",
        role=UserRole.ADMIN,
    )
    headers = {"Authorization": f"Bearer {admin_token}"}

    first = await client.post("/api/events", json=_event_payload(event_code="DUP-100"), headers=headers)
    assert first.status_code == 201

    second = await client.post(
        "/api/events",
        json=_event_payload(event_code="DUP-100", name="Another Event"),
        headers=headers,
    )
    assert second.status_code == 409


async def test_admin_updates_event_successfully(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """5. Admin successfully updates an event (including keeping its own code)."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-update@example.com",
        role=UserRole.ADMIN,
    )
    event = _seed_event(
        db_session,
        event_code="UPD-001",
        name="Original Name",
        venue="Old Hall",
        category="concert",
        event_date=datetime.now(UTC) + timedelta(days=20),
        ticket_price=Decimal("25.00"),
        available_seats=80,
    )

    updated_payload = _event_payload(
        event_code="UPD-001",
        name="Updated Concert Name",
        venue="Grand Arena",
        category="concert",
        ticket_price="75.50",
        available_seats=120,
    )
    response = await client.put(
        f"/api/events/{event.id}",
        json=updated_payload,
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Concert Name"
    assert data["venue"] == "Grand Arena"
    assert Decimal(str(data["ticket_price"])) == Decimal("75.50")
    assert data["available_seats"] == 120

    db_session.expire_all()
    refreshed = db_session.get(Event, event.id)
    assert refreshed is not None
    assert refreshed.name == "Updated Concert Name"
    assert refreshed.available_seats == 120


async def test_duplicate_event_code_during_update_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """6. Updating an event to another event's code is rejected with 409 Conflict."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-upd-dup@example.com",
        role=UserRole.ADMIN,
    )
    _seed_event(
        db_session,
        event_code="CODE-A",
        name="Event A",
        venue="Venue A",
        category="sports",
        event_date=datetime.now(UTC) + timedelta(days=10),
        ticket_price=Decimal("30.00"),
    )
    event_b = _seed_event(
        db_session,
        event_code="CODE-B",
        name="Event B",
        venue="Venue B",
        category="sports",
        event_date=datetime.now(UTC) + timedelta(days=12),
        ticket_price=Decimal("40.00"),
    )

    response = await client.put(
        f"/api/events/{event_b.id}",
        json=_event_payload(event_code="CODE-A", name="Event B Renamed"),
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 409


async def test_admin_deletes_event_successfully(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """7. Admin successfully deletes an event."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-del@example.com",
        role=UserRole.ADMIN,
    )
    event = _seed_event(
        db_session,
        event_code="DEL-001",
        name="To Delete",
        venue="Hall X",
        category="theatre",
        event_date=datetime.now(UTC) + timedelta(days=10),
        ticket_price=Decimal("20.00"),
    )

    event_id = event.id
    response = await client.delete(
        f"/api/events/{event_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 204

    db_session.expire_all()
    assert db_session.get(Event, event_id) is None


async def test_normal_user_and_anonymous_cannot_update_or_delete_events(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """8. Normal USER (403) and unauthenticated callers (401) cannot update or delete events."""
    user_token = _create_user_and_token(
        db_session,
        email="normal-rbac@example.com",
        role=UserRole.USER,
    )
    event = _seed_event(
        db_session,
        event_code="RBAC-001",
        name="Protected Event",
        venue="Main Stage",
        category="concert",
        event_date=datetime.now(UTC) + timedelta(days=15),
        ticket_price=Decimal("50.00"),
    )

    upd_user = await client.put(
        f"/api/events/{event.id}",
        json=_event_payload(event_code="RBAC-001"),
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert upd_user.status_code == 403

    del_user = await client.delete(
        f"/api/events/{event.id}",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert del_user.status_code == 403

    upd_anon = await client.put(
        f"/api/events/{event.id}",
        json=_event_payload(event_code="RBAC-001"),
    )
    assert upd_anon.status_code == 401

    del_anon = await client.delete(f"/api/events/{event.id}")
    assert del_anon.status_code == 401


async def test_missing_event_id_returns_404(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """9. Updating or deleting a non-existent event ID returns 404 Not Found."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-404@example.com",
        role=UserRole.ADMIN,
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    missing_id = uuid.uuid4()

    upd_response = await client.put(
        f"/api/events/{missing_id}",
        json=_event_payload(event_code="MISS-404"),
        headers=headers,
    )
    assert upd_response.status_code == 404
    assert upd_response.json()["detail"] == "Event not found."

    del_response = await client.delete(f"/api/events/{missing_id}", headers=headers)
    assert del_response.status_code == 404
    assert del_response.json()["detail"] == "Event not found."


async def test_unauthenticated_user_cannot_list_events(
    client: httpx.AsyncClient,
) -> None:
    """Unauthenticated request cannot list events."""
    response = await client.get("/api/events")
    assert response.status_code == 401


async def test_unauthenticated_user_cannot_search_events(
    client: httpx.AsyncClient,
) -> None:
    """Unauthenticated request cannot search events."""
    response = await client.get("/api/events/search", params={"name": "Rock"})
    assert response.status_code == 401


async def test_upcoming_event_listing_excludes_past_events(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """10. Authenticated GET /api/events returns only upcoming events sorted chronologically."""
    user_token = _create_user_and_token(
        db_session,
        email="user-list@example.com",
        role=UserRole.USER,
    )
    now = datetime.now(UTC)
    _seed_event(
        db_session,
        event_code="PAST-001",
        name="Past Show",
        venue="Old Venue",
        category="concert",
        event_date=now - timedelta(days=2),
        ticket_price=Decimal("30.00"),
    )
    _seed_event(
        db_session,
        event_code="FUT-002",
        name="Later Show",
        venue="Arena",
        category="concert",
        event_date=now + timedelta(days=10),
        ticket_price=Decimal("40.00"),
    )
    _seed_event(
        db_session,
        event_code="FUT-001",
        name="Soon Show",
        venue="Club",
        category="concert",
        event_date=now + timedelta(days=3),
        ticket_price=Decimal("25.00"),
    )

    response = await client.get(
        "/api/events",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    events = response.json()
    codes = [item["event_code"] for item in events]
    assert codes == ["FUT-001", "FUT-002"]


async def test_admin_event_listing_includes_past_and_inactive_events(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """GET /api/events/admin returns all events for ADMIN and rejects non-admins."""
    user_token = _create_user_and_token(
        db_session,
        email="user-admin-list@example.com",
        role=UserRole.USER,
    )
    admin_token = _create_user_and_token(
        db_session,
        email="admin-list-all@example.com",
        role=UserRole.ADMIN,
    )
    now = datetime.now(UTC)
    _seed_event(
        db_session,
        event_code="ADM-PAST",
        name="Past Event",
        venue="Old Hall",
        category="concert",
        event_date=now - timedelta(days=5),
        ticket_price=Decimal("20.00"),
    )
    inactive_event = Event(
        event_code="ADM-INACT",
        name="Inactive Event",
        venue="Side Stage",
        category="theatre",
        event_date=now + timedelta(days=5),
        ticket_price=Decimal("30.00"),
        available_seats=40,
        is_active=False,
    )
    db_session.add(inactive_event)
    db_session.commit()
    _seed_event(
        db_session,
        event_code="ADM-FUT",
        name="Future Active Event",
        venue="Main Arena",
        category="conference",
        event_date=now + timedelta(days=12),
        ticket_price=Decimal("50.00"),
    )

    assert (await client.get("/api/events/admin")).status_code == 401
    assert (
        await client.get(
            "/api/events/admin",
            headers={"Authorization": f"Bearer {user_token}"},
        )
    ).status_code == 403

    admin_resp = await client.get(
        "/api/events/admin",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_resp.status_code == 200
    codes = [item["event_code"] for item in admin_resp.json()]
    assert set(codes) == {"ADM-PAST", "ADM-INACT", "ADM-FUT"}


def _seed_search_dataset(db_session: Session) -> datetime:
    base = datetime.now(UTC)
    _seed_event(
        db_session,
        event_code="SRCH-1",
        name="Rock Symphony Night",
        venue="Madison Square Garden",
        category="concert",
        event_date=base + timedelta(days=5),
        ticket_price=Decimal("100.00"),
    )
    _seed_event(
        db_session,
        event_code="SRCH-2",
        name="AI Tech Summit",
        venue="Moscone Center",
        category="conference",
        event_date=base + timedelta(days=15),
        ticket_price=Decimal("250.00"),
    )
    _seed_event(
        db_session,
        event_code="SRCH-3",
        name="City Derby Football",
        venue="Wembley Stadium",
        category="sports",
        event_date=base + timedelta(days=25),
        ticket_price=Decimal("60.00"),
    )
    _seed_event(
        db_session,
        event_code="SRCH-PAST",
        name="Past Rock Concert",
        venue="Madison Square Garden",
        category="concert",
        event_date=base - timedelta(days=3),
        ticket_price=Decimal("100.00"),
    )
    return base


async def test_search_by_name(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """11. Search events by partial case-insensitive name."""
    user_token = _create_user_and_token(
        db_session,
        email="search-name@example.com",
        role=UserRole.USER,
    )
    _seed_search_dataset(db_session)

    response = await client.get(
        "/api/events/search",
        params={"name": "symphony"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["SRCH-1"]


async def test_search_by_venue(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """12. Search events by venue."""
    user_token = _create_user_and_token(
        db_session,
        email="search-venue@example.com",
        role=UserRole.USER,
    )
    _seed_search_dataset(db_session)

    response = await client.get(
        "/api/events/search",
        params={"venue": "moscone"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["SRCH-2"]


async def test_search_by_venue_matches_city_and_address(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Venue filter matches event venue name, city, and full venue address."""
    user_token = _create_user_and_token(
        db_session,
        email="search-city@example.com",
        role=UserRole.USER,
    )
    event = Event(
        event_code="SRCH-CITY",
        name="Sabarmati Founders Mixer",
        venue="Riverfront Centre West",
        city="Ahmedabad",
        venue_address="Sabarmati Riverfront Promenade",
        category="networking",
        event_date=datetime.now(UTC) + timedelta(days=10),
        ticket_price=Decimal("0.00"),
        available_seats=50,
    )
    db_session.add(event)
    db_session.commit()

    by_city = await client.get(
        "/api/events/search",
        params={"venue": "Ahmedabad"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert by_city.status_code == 200
    assert [e["event_code"] for e in by_city.json()] == ["SRCH-CITY"]

    by_addr = await client.get(
        "/api/events/search",
        params={"venue": "Promenade"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert by_addr.status_code == 200
    assert [e["event_code"] for e in by_addr.json()] == ["SRCH-CITY"]


async def test_search_by_category(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """13. Search events by category."""
    user_token = _create_user_and_token(
        db_session,
        email="search-cat@example.com",
        role=UserRole.USER,
    )
    _seed_search_dataset(db_session)

    response = await client.get(
        "/api/events/search",
        params={"category": "SPORTS"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["SRCH-3"]


async def test_search_by_date_range(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """14. Search events within a date range."""
    user_token = _create_user_and_token(
        db_session,
        email="search-date@example.com",
        role=UserRole.USER,
    )
    base = _seed_search_dataset(db_session)

    response = await client.get(
        "/api/events/search",
        params={
            "start_date": (base + timedelta(days=10)).isoformat(),
            "end_date": (base + timedelta(days=20)).isoformat(),
        },
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["SRCH-2"]


async def test_search_by_venue_matches_city_and_address(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Venue filter matches event venue name, city, and full venue address."""
    user_token = _create_user_and_token(
        db_session,
        email="search-city@example.com",
        role=UserRole.USER,
    )
    event = Event(
        event_code="SRCH-CITY",
        name="Sabarmati Founders Mixer",
        venue="Riverfront Centre West",
        city="Ahmedabad",
        venue_address="Sabarmati Riverfront Promenade",
        category="networking",
        event_date=datetime.now(UTC) + timedelta(days=10),
        ticket_price=Decimal("0.00"),
        available_seats=50,
    )
    db_session.add(event)
    db_session.commit()

    by_city = await client.get(
        "/api/events/search",
        params={"venue": "Ahmedabad"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert by_city.status_code == 200
    assert [e["event_code"] for e in by_city.json()] == ["SRCH-CITY"]

    by_addr = await client.get(
        "/api/events/search",
        params={"venue": "Promenade"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert by_addr.status_code == 200
    assert [e["event_code"] for e in by_addr.json()] == ["SRCH-CITY"]


async def test_search_by_price_range(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """15. Search events within a ticket price range."""
    user_token = _create_user_and_token(
        db_session,
        email="search-price@example.com",
        role=UserRole.USER,
    )
    _seed_search_dataset(db_session)

    response = await client.get(
        "/api/events/search",
        params={"min_price": "50", "max_price": "120"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["SRCH-1", "SRCH-3"]


async def test_search_combines_multiple_filters(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """16. Multiple search filters combine with AND semantics."""
    admin_token = _create_user_and_token(
        db_session,
        email="search-combined@example.com",
        role=UserRole.ADMIN,
    )
    base = _seed_search_dataset(db_session)
    _seed_event(
        db_session,
        event_code="SRCH-4",
        name="Rock Acoustic Night",
        venue="Madison Square Garden",
        category="concert",
        event_date=base + timedelta(days=8),
        ticket_price=Decimal("180.00"),
    )

    response = await client.get(
        "/api/events/search",
        params={
            "name": "Rock",
            "venue": "Madison",
            "category": "concert",
            "min_price": "150",
            "max_price": "200",
            "start_date": (base + timedelta(days=6)).isoformat(),
            "end_date": (base + timedelta(days=10)).isoformat(),
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["SRCH-4"]


async def test_invalid_event_data_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """17. Invalid event payloads and invalid search ranges are rejected with 422."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-invalid@example.com",
        role=UserRole.ADMIN,
    )
    headers = {"Authorization": f"Bearer {admin_token}"}

    neg_price = await client.post(
        "/api/events",
        json=_event_payload(event_code="INV-1", ticket_price="-5.00"),
        headers=headers,
    )
    assert neg_price.status_code == 422

    zero_seats = await client.post(
        "/api/events",
        json=_event_payload(event_code="INV-2", available_seats=0),
        headers=headers,
    )
    assert zero_seats.status_code == 422

    missing_fields = await client.post(
        "/api/events",
        json={"event_code": "INV-3"},
        headers=headers,
    )
    assert missing_fields.status_code == 422

    bad_price_range = await client.get(
        "/api/events/search",
        params={"min_price": "200", "max_price": "50"},
        headers=headers,
    )
    assert bad_price_range.status_code == 422

    now = datetime.now(UTC)
    bad_date_range = await client.get(
        "/api/events/search",
        params={
            "start_date": (now + timedelta(days=10)).isoformat(),
            "end_date": (now + timedelta(days=2)).isoformat(),
        },
        headers=headers,
    )
    assert bad_date_range.status_code == 422


async def test_invalid_update_does_not_modify_existing_event(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Invalid or conflicting update requests leave persisted event data unchanged."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-no-mutate@example.com",
        role=UserRole.ADMIN,
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    event = _seed_event(
        db_session,
        event_code="SAFE-001",
        name="Original Safe Event",
        venue="Original Venue",
        category="conference",
        event_date=datetime.now(UTC) + timedelta(days=14),
        ticket_price=Decimal("99.00"),
        available_seats=50,
    )

    bad_update = await client.put(
        f"/api/events/{event.id}",
        json=_event_payload(event_code="SAFE-001", name="Tampered", ticket_price="-10.00"),
        headers=headers,
    )
    assert bad_update.status_code == 422

    db_session.expire_all()
    stored = db_session.get(Event, event.id)
    assert stored is not None
    assert stored.name == "Original Safe Event"
    assert stored.ticket_price == Decimal("99.00")


def test_database_constraints_are_respected(db_session: Session) -> None:
    """18. PostgreSQL enforces unique event_code and non-negative price/seats constraints."""
    future = datetime.now(UTC) + timedelta(days=5)
    _seed_event(
        db_session,
        event_code="DB-UNIQUE-1",
        name="DB Event",
        venue="DB Venue",
        category="conference",
        event_date=future,
        ticket_price=Decimal("10.00"),
        available_seats=10,
    )

    dup_event = Event(
        event_code="DB-UNIQUE-1",
        name="Duplicate DB Event",
        venue="DB Venue",
        category="conference",
        event_date=future,
        ticket_price=Decimal("10.00"),
        available_seats=10,
    )
    db_session.add(dup_event)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    neg_price_event = Event(
        event_code="DB-NEG-PRICE",
        name="Bad Price",
        venue="DB Venue",
        category="conference",
        event_date=future,
        ticket_price=Decimal("-1.00"),
        available_seats=10,
    )
    db_session.add(neg_price_event)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    neg_seats_event = Event(
        event_code="DB-NEG-SEATS",
        name="Bad Seats",
        venue="DB Venue",
        category="conference",
        event_date=future,
        ticket_price=Decimal("10.00"),
        available_seats=-1,
    )
    db_session.add(neg_seats_event)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()
