# Event Ticket Booking System

Full-stack Event Ticket Booking System built for the Incubyte TDD Assessment using FastAPI, SQLAlchemy 2.x, PostgreSQL, Alembic, Pytest, React, TypeScript, and Tailwind CSS.

## Implemented Scope (Phases 1–5)

- **Phase 1**: FastAPI + PostgreSQL + Alembic backend and React + TypeScript + Vite + Tailwind CSS frontend initialization.
- **Phase 2**: `User` model, Argon2id password hashing, HS256 JWT authentication, role-based access control (`USER`, `ADMIN`), and development-only admin seed CLI (`python -m app.cli.seed_admin`).
- **Phase 3**: `Event` model, unique `event_code`, upcoming event listing, multi-filter search, and admin-only event CRUD.
- **Phase 4**: Transaction-safe Booking Engine backend with PostgreSQL row-level locking (`SELECT ... FOR UPDATE`), backend price calculation, price snapshot persistence, and booking history/detail APIs.
- **Phase 5**: Atomic Booking Cancellation and Inventory Restoration (`POST /api/bookings/{booking_id}/cancel`) with owner-only authorization, event start-time checks, and concurrent double-cancellation protection.

---

## Local Setup

1. Copy `.env.example` to `.env` and set your PostgreSQL credentials and `JWT_SECRET_KEY`.
2. Ensure PostgreSQL databases `event_booking_db` and `event_booking_test_db` exist.
3. Run backend migrations and start the API server:

```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

4. Run the backend test suite (executes against PostgreSQL `event_booking_test_db`):

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

---

## Database Relationships

```text
users (1) ────────< bookings >──────── (1) events
```

- **`users`** (`id` UUID PK, `name`, unique `email`, `password_hash`, `role` `USER|ADMIN`, `created_at`)
- **`events`** (`id` UUID PK, unique `event_code`, `name`, `venue`, `category`, `event_date`, `ticket_price` `NUMERIC(10,2)`, `available_seats`, `is_active`, `created_at`, `updated_at`)
- **`bookings`** (`id` UUID PK, unique `booking_reference`, `user_id` FK → `users.id` `RESTRICT`, `event_id` FK → `events.id` `RESTRICT`, `quantity`, `unit_price` `NUMERIC(10,2)`, `total_amount` `NUMERIC(12,2)`, `booking_status` `CONFIRMED|CANCELLED`, `created_at`, `updated_at`)

Database `CHECK` constraints enforce:
- `events.ticket_price >= 0` and `events.available_seats >= 0`
- `bookings.quantity > 0`, `bookings.unit_price >= 0`, and `bookings.total_amount >= 0`

---

## Booking Engine Architecture (Phase 4)

### Booking Creation Workflow

1. Authenticated user calls `POST /api/bookings/` (`{ "event_id": "<uuid>", "quantity": 2 }`) or `POST /api/events/{event_id}/book` (`{ "tickets": 2 }`).
2. Pydantic validates `quantity` / `tickets` as a strict positive integer (`> 0`).
3. Within a single PostgreSQL transaction in `booking_service.create_booking`:
   - Loads the target `Event` row using `SELECT ... FOR UPDATE` (`with_for_update()`).
   - Verifies the event exists (`404`), `is_active` is `True` (`400`), and `event_date > now(UTC)` (`400`).
   - Verifies `available_seats >= quantity` (`409`).
   - Reads `unit_price` directly from `event.ticket_price` in the database and computes `total_amount = (unit_price * quantity).quantize(Decimal("0.01"))` on the server (ignoring any client-supplied prices or totals).
   - Deducts `event.available_seats -= quantity`.
   - Generates a unique `booking_reference` (`BKG-...`, retrying inside a PostgreSQL savepoint on the rare chance of a reference collision) and inserts the `Booking` with `booking_status = CONFIRMED`.
   - Commits atomically; any exception triggers `db.rollback()` so seats are never deducted on failure.

### Inventory Deduction & Concurrency Strategy

- Concurrent booking requests and admin seat additions (`POST /api/events/{event_id}/add-seats`) acquire an exclusive row-level lock on the `events` row via `SELECT ... FOR UPDATE`.
- Simultaneous transactions targeting the same event serialize at the PostgreSQL row lock, check up-to-date `available_seats`, and prevent overselling or negative seat counts.

### Booking API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/bookings/` | Authenticated (`USER` / `ADMIN`) | Create booking (`event_id`, `quantity`) |
| `GET` | `/api/bookings/` | Authenticated (`USER` / `ADMIN`) | List caller's booking history |
| `GET` | `/api/bookings/me` | Authenticated (`USER` / `ADMIN`) | List logged-in user's bookings |
| `GET` | `/api/bookings/{booking_id}` | Owner or `ADMIN` | Get single booking details |
| `POST` | `/api/bookings/{booking_id}/cancel` | Booking owner only | Cancel confirmed booking & restore seats |
| `POST` | `/api/events/{event_id}/book` | Authenticated (`USER` / `ADMIN`) | Book tickets for event (`tickets`) |
| `POST` | `/api/events/{event_id}/add-seats` | `ADMIN` only | Add seats to an event (`seats`) |

### Booking Error Responses

| Status | Condition |
|---|---|
| `400 Bad Request` | Event is inactive/cancelled or event start time has passed on booking |
| `401 Unauthorized` | Missing, invalid, or expired JWT Bearer token |
| `403 Forbidden` | Accessing/cancelling another user's booking or non-admin calling admin-only routes |
| `404 Not Found` | Event ID or booking ID does not exist |
| `409 Conflict` | Insufficient seats, already cancelled, cancelling after event start, or deleting an event with existing bookings |
| `422 Unprocessable Entity` | Invalid UUID, zero/negative/non-integer quantity, or missing fields |

---

## Booking Cancellation Architecture (Phase 5)

### Cancellation Workflow & Eligibility

1. Authenticated user calls `POST /api/bookings/{booking_id}/cancel`.
2. Within a single PostgreSQL transaction in `booking_service.cancel_booking`:
   - Reads the immutable `event_id` for `booking_id` (`404` if missing).
   - Acquires PostgreSQL row-level locks in canonical order: `events` row first (`SELECT ... FOR UPDATE`), then `bookings` row (`SELECT ... FOR UPDATE`), matching `create_booking` to prevent deadlocks.
   - Verifies strict owner-only authorization (`booking.user_id == current_user.id`, returning `403` for other users including non-owner admins).
   - Verifies `booking.booking_status == CONFIRMED` (`409` if already `CANCELLED`).
   - Verifies `event.event_date > now(UTC)` (`409` if the event has already started).
   - Updates `booking_status` to `CANCELLED` (preserving original `quantity`, `unit_price`, `total_amount`, and history) and atomically restores `event.available_seats += booking.quantity`.
   - Commits both changes together; any failure triggers `db.rollback()`.

### Example Cancellation Request & Response

**Request**

```http
POST /api/bookings/11111111-2222-3333-4444-555555555555/cancel
Authorization: Bearer <jwt_access_token>
```

**Response (`200 OK`)**

```json
{
  "id": "11111111-2222-3333-4444-555555555555",
  "booking_reference": "BKG-A1B2C3D4E5F6",
  "user_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  "event_id": "99999999-8888-7777-6666-555555555555",
  "quantity": 2,
  "unit_price": "49.99",
  "total_amount": "99.98",
  "booking_status": "CANCELLED",
  "created_at": "2026-12-11T08:00:00Z",
  "updated_at": "2026-12-11T08:05:00Z"
}
```

**Conflict Response (`409 Conflict` when already cancelled)**

```json
{
  "detail": "Booking is already cancelled."
}
```
