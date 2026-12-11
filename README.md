# Event Ticket Booking System

Full-stack Event Ticket Booking System built for the Incubyte TDD Assessment using FastAPI, SQLAlchemy 2.x, PostgreSQL, Alembic, Pytest, React 19, TypeScript, Vite, Tailwind CSS 4, Vitest, and React Testing Library.

## Implemented Scope (Phases 1–6)

- **Phase 1**: FastAPI + PostgreSQL + Alembic backend and React + TypeScript + Vite + Tailwind CSS frontend initialization.
- **Phase 2**: `User` model, Argon2id password hashing, HS256 JWT authentication, role-based access control (`USER`, `ADMIN`), and development-only admin seed CLI (`python -m app.cli.seed_admin`).
- **Phase 3**: `Event` model, unique `event_code`, upcoming event listing, multi-filter search, and admin-only event CRUD plus `GET /api/events/admin`.
- **Phase 4**: Transaction-safe Booking Engine backend with PostgreSQL row-level locking (`SELECT ... FOR UPDATE`), backend price calculation, price snapshot persistence (`BookingResponse.event`), savepoint retry on booking reference collision, and booking history/detail APIs.
- **Phase 5**: Atomic Booking Cancellation and Inventory Restoration (`POST /api/bookings/{booking_id}/cancel`) with owner-only authorization, event start-time checks, and concurrent double-cancellation protection.
- **Phase 6**: Responsive React + TypeScript + Tailwind CSS 4 SPA featuring authentication (`LoginPage`, `RegisterPage`), `EventsPage` & `EventDetailsPage` with search/filters, `BookingModal`, `BookingsPage` with cancellation eligibility & confirmation dialog, `AdminEventsPage` for event & seat management, and React Bits UI components (`SpotlightCard`, `BlurText`, `StarBorder`, `CountUp`, `AnimatedList`).

---

## Local Setup & Startup

### 1. Environment & PostgreSQL

1. Copy `.env.example` to `.env` and set your PostgreSQL credentials and `JWT_SECRET_KEY`.
2. Ensure PostgreSQL databases `event_booking_db` and `event_booking_test_db` exist.

### 2. Backend (`backend/`)

```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

Optional development admin seed (reads `SEED_ADMIN_*` from `.env`):

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.cli.seed_admin
```

### 3. Frontend (`frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Running Tests & Production Build

```powershell
# Backend (PostgreSQL integration + concurrency suite)
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend (Vitest + React Testing Library + production TypeScript/Vite build)
cd frontend
npm run test
npm run build
```

---

## Database Relationships

```text
users (1) ────────< bookings >──────── (1) events
```

- **`users`** (`id` UUID PK, `name`, unique `email`, `password_hash`, `role` `USER|ADMIN`, `created_at`)
- **`events`** (`id` UUID PK, unique `event_code`, `name`, `venue`, `category`, `event_date`, `ticket_price` `NUMERIC(10,2)`, `available_seats`, `is_active`, `created_at`, `updated_at`)
- **`bookings`** (`id` UUID PK, unique `booking_reference`, `user_id` FK → `users.id` `RESTRICT`, `event_id` FK → `events.id` `RESTRICT`, `quantity`, `unit_price` `NUMERIC(10,2)`, `total_amount` `NUMERIC(12,2)`, `booking_status` `CONFIRMED|CANCELLED`, `created_at`, `updated_at`)

---

## Booking & Cancellation Architecture

### Booking Creation Workflow

1. Authenticated user calls `POST /api/bookings/` (`{ "event_id": "<uuid>", "quantity": 2 }`) or `POST /api/events/{event_id}/book` (`{ "tickets": 2 }`).
2. Within a single PostgreSQL transaction in `booking_service.create_booking`:
   - Locks the target `Event` row via `SELECT ... FOR UPDATE`.
   - Verifies the event exists (`404`), `is_active` is `True` (`400`), `event_date > now(UTC)` (`400`), and `available_seats >= quantity` (`409`).
   - Computes `total_amount = (unit_price * quantity).quantize(Decimal("0.01"))` on the backend.
   - Deducts `event.available_seats -= quantity`, generates a unique `booking_reference` (with savepoint retry on rare collision), inserts `Booking` (`CONFIRMED`), and commits atomically.

### Cancellation Workflow & Eligibility

1. Authenticated owner calls `POST /api/bookings/{booking_id}/cancel`.
2. Within a single PostgreSQL transaction in `booking_service.cancel_booking`:
   - Acquires row locks in canonical order (`events` → `bookings`) matching `create_booking` to prevent deadlocks.
   - Enforces owner-only authorization (`403` for any other user, including non-owner admins), `CONFIRMED` status (`409` if already cancelled), and `event_date > now(UTC)` (`409` if started).
   - Transitions `booking_status` to `CANCELLED`, restores `event.available_seats += booking.quantity`, and commits atomically.

See [FRONTEND_API_MAPPING.md](docs/FRONTEND_API_MAPPING.md) and [PHASE_6_COMPLETION_REPORT.md](docs/PHASE_6_COMPLETION_REPORT.md) for the complete API matrix, frontend architecture, and verification details.

---

## Known Limitations & Assessment Deliverables Checklist

- **Browser E2E spot-check**: Automated frontend tests ran in Vitest + `jsdom` and live HTTP integration ran against Uvicorn + Vite, while `chrome_devtools` MCP browser automation was unavailable in the agent environment.
- **Event active status**: `Event.is_active` is displayed read-only in the Admin table (no activation toggle endpoint exists).
- **Pre-submission items remaining**: Capture UI screenshots for `README.md`, add the `"My AI Usage"` reflection section, attach test report output, and export raw AI conversation history into `prompts/`.
