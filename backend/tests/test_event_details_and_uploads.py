from datetime import UTC, datetime, time, timedelta
from decimal import Decimal
from pathlib import Path

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password
from app.models.event import Event
from app.models.user import User, UserRole

MINIMAL_PNG = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc`\x00\x00\x00\x02\x00\x01\xe2!\xbc3"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)
MINIMAL_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
MINIMAL_WEBP = b"RIFF\x18\x00\x00\x00WEBPVP8 \x0c\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00"


def _create_user_and_token(
    db_session: Session,
    *,
    email: str,
    role: UserRole,
) -> str:
    user = User(
        name="Test Account",
        email=email,
        password_hash=hash_password("StrongPass123!"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return create_access_token(subject=str(user.id), role=user.role.value)


def _future_iso(days: int = 12) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


async def test_admin_creates_and_updates_event_with_complete_details_and_image(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Admin can create and update events with full metadata and image URL."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-full@example.com",
        role=UserRole.ADMIN,
    )

    payload = {
        "event_code": "FULL-2027-01",
        "name": "Ahmedabad Tech Innovation Expo",
        "description": "Full-day conference covering cloud architecture, DevOps, and AI systems.",
        "category": "Technology Conference",
        "event_date": _future_iso(20),
        "start_time": "09:30:00",
        "end_time": "17:30:00",
        "venue": "Gujarat University Convention Centre",
        "venue_address": "132 Feet Ring Road, Navrangpura",
        "city": "Ahmedabad",
        "ticket_price": "499.00",
        "total_seats": 250,
        "available_seats": 250,
        "image_url": "/uploads/samples/tech-conference.png",
    }

    create_resp = await client.post(
        "/api/events",
        json=payload,
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    assert created["description"] == payload["description"]
    assert created["start_time"] == "09:30:00"
    assert created["end_time"] == "17:30:00"
    assert created["venue_address"] == payload["venue_address"]
    assert created["city"] == "Ahmedabad"
    assert created["total_seats"] == 250
    assert created["available_seats"] == 250
    assert created["image_url"] == "/uploads/samples/tech-conference.png"

    # Update event replacing details and clearing image_url
    update_payload = {
        **payload,
        "name": "Ahmedabad Tech Innovation Expo Day 2",
        "end_time": "18:30:00",
        "city": "Gandhinagar",
        "image_url": None,
    }
    update_resp = await client.put(
        f"/api/events/{created['id']}",
        json=update_payload,
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert update_resp.status_code == 200
    updated = update_resp.json()
    assert updated["name"] == "Ahmedabad Tech Innovation Expo Day 2"
    assert updated["end_time"] == "18:30:00"
    assert updated["city"] == "Gandhinagar"
    assert updated["image_url"] is None


async def test_event_validation_rejects_invalid_times_capacity_and_unsafe_image_url(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Validation rejects end_time <= start_time, available > total seats, and unsafe image URLs."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-val@example.com",
        role=UserRole.ADMIN,
    )
    base = {
        "event_code": "VAL-2027-01",
        "name": "Validation Summit",
        "category": "Business Summit",
        "event_date": _future_iso(10),
        "venue": "Civic Hall",
        "ticket_price": "25.00",
        "available_seats": 50,
    }

    bad_time = await client.post(
        "/api/events",
        json={**base, "start_time": "18:00:00", "end_time": "16:00:00"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert bad_time.status_code == 422

    bad_seats = await client.post(
        "/api/events",
        json={**base, "event_code": "VAL-2027-02", "total_seats": 20, "available_seats": 50},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert bad_seats.status_code == 422

    bad_url = await client.post(
        "/api/events",
        json={**base, "event_code": "VAL-2027-03", "image_url": "javascript:alert(1)"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert bad_url.status_code == 422


async def test_admin_can_upload_valid_images_and_retrieve_static_file(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Admin uploads JPG/PNG/WebP images and frontend can fetch them via returned URL."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-upload@example.com",
        role=UserRole.ADMIN,
    )
    created_paths: list[Path] = []
    backend_root = Path(__file__).resolve().parents[1]

    try:
        for filename, content, mime in [
            ("poster.png", MINIMAL_PNG, "image/png"),
            ("poster.jpg", MINIMAL_JPEG, "image/jpeg"),
            ("poster.webp", MINIMAL_WEBP, "image/webp"),
        ]:
            resp = await client.post(
                "/api/events/upload-image",
                files={"file": (filename, content, mime)},
                headers={"Authorization": f"Bearer {admin_token}"},
            )
            assert resp.status_code == 201
            image_url = resp.json()["image_url"]
            assert image_url.startswith("/uploads/events/")

            file_on_disk = backend_root / image_url.lstrip("/")
            assert file_on_disk.exists()
            created_paths.append(file_on_disk)

            fetch_resp = await client.get(image_url)
            assert fetch_resp.status_code == 200
            assert fetch_resp.content == content
    finally:
        for path in created_paths:
            path.unlink(missing_ok=True)


async def test_image_upload_authorization_and_security_validation(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Reject unauthenticated, non-admin, invalid-type, spoofed, empty, and oversized uploads."""
    user_token = _create_user_and_token(
        db_session,
        email="user-upload@example.com",
        role=UserRole.USER,
    )
    admin_token = _create_user_and_token(
        db_session,
        email="admin-sec@example.com",
        role=UserRole.ADMIN,
    )

    unauth = await client.post(
        "/api/events/upload-image",
        files={"file": ("poster.png", MINIMAL_PNG, "image/png")},
    )
    assert unauth.status_code == 401

    forbidden = await client.post(
        "/api/events/upload-image",
        files={"file": ("poster.png", MINIMAL_PNG, "image/png")},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden.status_code == 403

    bad_ext = await client.post(
        "/api/events/upload-image",
        files={"file": ("payload.svg", b"<svg></svg>", "image/svg+xml")},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert bad_ext.status_code == 400

    spoofed = await client.post(
        "/api/events/upload-image",
        files={"file": ("fake.png", b"NOT_A_REAL_PNG_FILE", "image/png")},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert spoofed.status_code == 400

    empty_file = await client.post(
        "/api/events/upload-image",
        files={"file": ("empty.png", b"", "image/png")},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert empty_file.status_code == 400

    oversized = await client.post(
        "/api/events/upload-image",
        files={"file": ("huge.png", MINIMAL_PNG + b"0" * (5 * 1024 * 1024 + 10), "image/png")},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert oversized.status_code == 413


async def test_add_seats_keeps_total_seats_consistent_and_booking_uses_existing_flow(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """Adding seats updates total_seats if needed, and bookings return nested event metadata."""
    admin_token = _create_user_and_token(
        db_session,
        email="admin-seats@example.com",
        role=UserRole.ADMIN,
    )
    user_token = _create_user_and_token(
        db_session,
        email="buyer@example.com",
        role=UserRole.USER,
    )

    create_resp = await client.post(
        "/api/events",
        json={
            "event_code": "SEAT-2027-01",
            "name": "Seat Check Event",
            "description": "Testing seat addition consistency.",
            "category": "Data Science Workshop",
            "event_date": _future_iso(14),
            "start_time": "10:00:00",
            "end_time": "13:00:00",
            "venue": "IIM Ahmedabad Auditorium",
            "venue_address": "Vastrapur",
            "city": "Ahmedabad",
            "ticket_price": "20.00",
            "total_seats": 10,
            "available_seats": 10,
            "image_url": "/uploads/samples/data-science-workshop.png",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert create_resp.status_code == 201
    evt_id = create_resp.json()["id"]

    top_up = await client.post(
        f"/api/events/{evt_id}/add-seats",
        json={"seats": 5},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert top_up.status_code == 200
    assert top_up.json()["available_seats"] == 15
    assert top_up.json()["total_seats"] == 15

    book = await client.post(
        "/api/bookings/",
        json={"event_id": evt_id, "quantity": 2},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert book.status_code == 201
    assert book.json()["event"]["image_url"] == "/uploads/samples/data-science-workshop.png"
    assert book.json()["event"]["city"] == "Ahmedabad"


def test_seed_sample_events_creates_12_idempotent_events_without_touching_existing(
    db_session: Session,
) -> None:
    """Sample seed script creates 12 realistic events, distinct images, and preserves user events."""
    from app.cli.seed_sample_events import SAMPLE_EVENTS, seed_sample_events

    existing_user_event = Event(
        event_code="CUSTOM-USER-01",
        name="User Custom Meetup",
        venue="Custom Venue",
        category="Meetup",
        event_date=datetime.now(UTC) + timedelta(days=30),
        ticket_price=Decimal("10.00"),
        available_seats=25,
    )
    db_session.add(existing_user_event)
    db_session.commit()

    assert len(SAMPLE_EVENTS) == 12
    created_first = seed_sample_events(db_session)
    assert created_first == 12

    created_second = seed_sample_events(db_session)
    assert created_second == 0

    all_events = list(db_session.scalars(select(Event)).all())
    assert len(all_events) == 13

    user_evt = next(e for e in all_events if e.event_code == "CUSTOM-USER-01")
    assert user_evt.name == "User Custom Meetup"

    seeded = [e for e in all_events if e.event_code != "CUSTOM-USER-01"]
    categories = {e.category for e in seeded}
    images = [e.image_url for e in seeded]
    assert len(categories) == 12
    assert all(img and img.startswith("/uploads/samples/") for img in images)
    assert len(set(images)) == 12
    assert any(e.ticket_price == Decimal("0.00") for e in seeded)
    assert any(e.ticket_price > Decimal("0.00") for e in seeded)
    assert any(e.available_seats == 0 for e in seeded)
    assert all(e.event_date > datetime.now(UTC) for e in seeded)
    assert all(e.description and e.venue_address and e.city and e.start_time and e.end_time for e in seeded)
