# Event Ticket Booking System

A full-stack Event Ticket Booking System built for the Incubyte Software Craftsperson Apprentice assessment using **FastAPI, SQLAlchemy 2.x, PostgreSQL, Alembic, Pytest, React 19, TypeScript, Tailwind CSS 4, Vitest, and React Testing Library**.

---

## 1. Project Overview

**EventPass** enables authenticated attendees to browse and filter upcoming events, inspect detailed event schedules and venues in a floating modal (or direct route), reserve tickets atomically in Indian Rupees (`INR` / `₹`), manage reservations, and cancel eligible bookings before an event begins. Administrators manage the event catalog, upload JPG/PNG/WebP event posters, and top up seat capacities through a role-protected Admin Console.

---

## 2. Problem Statement

Event ticketing platforms face strict correctness and concurrency challenges:

- Multiple users attempting to book the last remaining seats simultaneously must never oversell available inventory.
- Ticket prices and total charges must be computed and locked server-side so client tampering cannot alter prices.
- Cancelled reservations must restore the exact ticket quantity atomically without double restoration under concurrent cancellation requests or post-start abuse.
- Administrative capabilities (creating, updating, deleting events, uploading posters, and adding seats) must be strictly enforced on the backend rather than relying solely on frontend UI guards.

---

## 3. Project Objectives

1. Enforce genuine **Test-Driven Development (Red-Green-Refactor)** across backend and frontend features.
2. Use real **PostgreSQL** ACID transactions and row-level locking (`SELECT ... FOR UPDATE`) for inventory safety.
3. Enforce **Argon2id** password hashing, **HS256 JWT** authentication, and **USER / ADMIN** RBAC on the backend.
4. Provide a clean, responsive, dark-themed (`#060010` React Bits aesthetic) Single Page Application integrated strictly with the live FastAPI backend.
5. Maintain transparent AI usage documentation and verifiable test evidence.

---

## 4. Key Features

- **Authentication & Authorization**:
  - User registration (`POST /api/auth/register`) strictly creating `USER` accounts, login (`POST /api/auth/login`), and profile hydration (`GET /api/auth/me`).
  - Argon2id password hashing and HS256 JWT tokens with expiration validation.
  - Development-only CLI script (`python -m app.cli.seed_admin`) for provisioning `ADMIN` accounts from environment variables.
- **Event Discovery, Search & Filtering**:
  - Upcoming active event listing (`GET /api/events`) and combined filtering (`GET /api/events/search`) by event name, venue/city/address, category, date range, and INR price range.
  - Floating Event Details modal preserving active search/filter state on close, plus direct `/events/:eventId` route support.
  - Automatic booking disabling on sold-out (`0` seats), past/started, or inactive events.
- **Transactional Ticket Booking Engine**:
  - Quantity selector (`1 .. available_seats`) with instant INR preview and authoritative backend price calculation (`unit_price` snapshot + `total_amount`).
  - PostgreSQL `SELECT ... FOR UPDATE` row locking preventing overselling under concurrent requests, plus savepoint retry for unique `BKG-...` references.
- **My Bookings & Atomic Cancellation**:
  - Booking history with `All`, `Confirmed`, and `Cancelled` tabs and nested event metadata (`BookingEventSummary`).
  - Owner-only pre-event cancellation (`POST /api/bookings/{booking_id}/cancel`) acquiring locks in canonical order (`events` -> `bookings`) to restore seats atomically once while preserving cancelled records.
- **Admin Event, Poster & Seat Management**:
  - Complete event catalog view (`GET /api/events/admin`) including upcoming, past, active, and inactive events.
  - Create and edit forms supporting manual entry of description, date, start/end times, venue name, full address, city, INR ticket price, total/available seats, and admin-only JPG/PNG/WebP poster upload (`POST /api/events/upload-image`, magic-byte + 5 MB validated).
  - Seat capacity additions (`POST /api/events/{event_id}/add-seats`) and conflict-protected deletion (`DELETE /api/events/{event_id}` returning `409 Conflict` when bookings exist).
  - Idempotent sample event seed CLI (`python -m app.cli.seed_sample_events`) populating 12 demo events with bespoke posters.

---

## 5. Technology Stack

| Layer | Technologies |
|---|---|
| **Backend API** | Python 3.13.5, FastAPI, Pydantic v2, `pydantic-settings`, `python-multipart` |
| **Database & Migrations** | PostgreSQL, SQLAlchemy 2.x, Alembic, `psycopg[binary]` |
| **Security** | Argon2id (`argon2-cffi`), PyJWT (`HS256`), `email-validator` |
| **Frontend SPA** | React 19, TypeScript 5.7, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), React Router v7, Axios, Lucide React, Motion |
| **Testing & QA** | Pytest, `pytest-asyncio`, HTTPX, Vitest, jsdom, React Testing Library, `@testing-library/user-event`, Playwright (Chromium) |

---

## 6. System Architecture

For full architectural diagrams (system flow, DB ER diagram, auth sequence, upload pipeline, `SELECT ... FOR UPDATE` booking serialization, and cancellation lock ordering), see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

High-level request flow:
- **Frontend SPA (`http://localhost:5173`)** communicates via Axios (`apiClient.ts`) with Bearer JWT injection and centralized error normalization.
- **FastAPI Backend (`http://127.0.0.1:8000`)** validates requests through Pydantic schemas, enforces auth/RBAC via `deps.py`, delegates domain transactions to `services/`, persists to **PostgreSQL**, and serves uploaded/sample posters under `/uploads`.

---

## 7. Application Screenshots

All 12 screenshots below were captured in headless Chromium against the running FastAPI + PostgreSQL + Vite application (see [docs/screenshots/README.md](docs/screenshots/README.md)):

### Authentication (`Login` & `Register`)
![Login Page](docs/screenshots/01-login.png)
![Registration Page](docs/screenshots/02-register.png)

### Events Dashboard & Floating Event Details
![Events Dashboard](docs/screenshots/03-events-dashboard.png)
![Event Details Modal](docs/screenshots/04-event-details.png)

### Booking Workflow & E-Ticket Confirmation
![Booking Modal](docs/screenshots/05-booking-modal.png)
![Booking Confirmation](docs/screenshots/06-booking-confirmation.png)

### My Bookings & Cancellation Dialog
![My Bookings](docs/screenshots/07-my-bookings.png)
![Cancellation Confirmation](docs/screenshots/08-cancellation-confirmation.png)

### Admin Console, Event Form & Seat Management
![Admin Dashboard](docs/screenshots/09-admin-dashboard.png)
![Admin Event Form](docs/screenshots/10-admin-event-form.png)
![Admin Add Seats Modal](docs/screenshots/11-admin-add-seats-form.png)

### Mobile Responsive View (`375x812`)
![Mobile Events Dashboard](docs/screenshots/12-mobile-events-dashboard.png)

---

## 8. Project Directory Structure

```text
incubyte-event-ticket-booking/
├── backend/
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/                 # 4 Alembic schema migrations (head: eb732580c96a)
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py               # get_current_user, require_roles, require_admin
│   │   │   └── routes/               # health.py, auth.py, events.py, bookings.py
│   │   ├── cli/                      # seed_admin.py, seed_sample_events.py
│   │   ├── core/                     # config.py, database.py, security.py
│   │   ├── models/                   # user.py, event.py, booking.py
│   │   ├── schemas/                  # auth.py, event.py, booking.py
│   │   ├── services/                 # auth_service.py, event_service.py, booking_service.py, upload_service.py
│   │   └── main.py                   # FastAPI app, CORS, /api routers, /uploads StaticFiles
│   ├── tests/                        # 7 Pytest integration/concurrency suites (82 tests)
│   ├── uploads/
│   │   ├── events/                   # Runtime uploaded posters (gitignored except .gitkeep)
│   │   └── samples/                  # 12 tracked PNG posters for demo events
│   ├── alembic.ini
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/                # AddSeatsModal, AdminEventTable, DeleteEventDialog, EventFormModal
│   │   │   ├── bookings/             # BookingCard, BookingModal, CancelBookingDialog
│   │   │   ├── common/               # ProtectedRoute, AdminRoute
│   │   │   ├── events/               # EventCard, EventDetailsModal, EventFilters, EventPoster
│   │   │   ├── layout/               # AppShell, Navbar, PageHeader
│   │   │   ├── reactbits/            # AnimatedContent, AnimatedList, BlurText, ClickSpark, CountUp, GradientText, ShinyText, SpotlightCard, StarBorder
│   │   │   └── ui/                   # Badge, Button, EmptyState, ErrorBanner, Input, LoadingSkeleton, LoadingSpinner, Modal, Toast
│   │   ├── context/                  # AuthContext, ToastContext
│   │   ├── hooks/                    # useAuth, useDebounce, useToast
│   │   ├── pages/                    # auth/, events/, bookings/, admin/, NotFoundPage.tsx
│   │   ├── routes/                   # AppRouter.tsx (React.lazy + Suspense)
│   │   ├── services/                 # apiClient.ts, authService.ts, eventService.ts, bookingService.ts
│   │   ├── styles/                   # index.css (Tailwind v4 theme & React Bits dark tokens)
│   │   ├── types/                    # api.ts, auth.ts, event.ts, eventPayloads.ts, booking.ts
│   │   ├── utils/                    # categoryTheme.ts, errorParser.ts, eventStatus.ts, formatters.ts, tokenStorage.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── setupTests.ts
│   ├── tests/                        # 11 Vitest suites + src/App.test.tsx (44 tests)
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── docs/
│   ├── screenshots/                  # 12 verified Chromium screenshots + README.md
│   ├── ARCHITECTURE.md               # System, ER, and concurrency lifecycle diagrams
│   ├── TEST_REPORT.md                # Verified automated & E2E test evidence
│   └── FRONTEND_API_MAPPING.md       # Frontend-to-backend API contract mapping
├── prompts/                          # Redacted Antigravity AI session transcripts + README.md
├── .env.example
├── .gitignore
├── AGENTS.md
└── README.md
```

---

## 9. Database Design

PostgreSQL stores three core tables (`users`, `events`, `bookings`) linked with `ON DELETE RESTRICT` foreign keys so booking history cannot be silently orphaned:

- **`users`**: `id` (`UUID` PK), `name`, `email` (unique indexed, normalized lowercase), `password_hash` (Argon2id), `role` (`USER` | `ADMIN`), `created_at` (`TIMESTAMPTZ`).
- **`events`**: `id` (`UUID` PK), `event_code` (unique indexed), `name` (indexed), `description` (`TEXT`), `venue` (indexed), `venue_address`, `city` (indexed), `category` (indexed), `event_date` (`TIMESTAMPTZ`, indexed), `start_time` (`TIME`), `end_time` (`TIME`), `ticket_price` (`NUMERIC(10,2)`, `>= 0`), `total_seats` (`>= 0`), `available_seats` (`>= 0`), `image_url`, `is_active` (`BOOLEAN`), `created_at`, `updated_at`.
- **`bookings`**: `id` (`UUID` PK), `booking_reference` (unique `BKG-...`, indexed), `user_id` (FK -> `users.id`), `event_id` (FK -> `events.id`), `quantity` (`> 0`), `unit_price` (`NUMERIC(10,2)`, `>= 0`), `total_amount` (`NUMERIC(12,2)`, `>= 0`), `booking_status` (`CONFIRMED` | `CANCELLED`), `created_at`, `updated_at`.

---

## 10. Authentication & Authorization

- **Password Security**: `backend/app/core/security.py` hashes and verifies passwords with Argon2id (`argon2.PasswordHasher(type=Type.ID)`). Passwords and hashes are never logged or included in `UserResponse`.
- **JWT Tokens**: Signed using `HS256` with `JWT_SECRET_KEY` from environment configuration (`sub`, `role`, `iat`, `exp`). Missing, malformed, or expired tokens return `401 Unauthorized`.
- **RBAC**:
  - Public `/api/auth/register` always creates `USER` accounts (`UserRegisterRequest` rejects/ignores role escalation).
  - Admin operations (`POST/PUT/DELETE /api/events`, `GET /api/events/admin`, `POST /api/events/upload-image`, `POST /api/events/{id}/add-seats`, `GET /api/auth/admin-only`) require `UserRole.ADMIN` (`403 Forbidden` otherwise).

---

## 11. API Documentation

All API routes are mounted under `/api` (plus static poster serving under `/uploads`). Interactive Swagger/OpenAPI docs are available at `http://127.0.0.1:8000/docs` when running locally.

### Health

| Method | URL | Auth / Role | Request | Success Response | Error Responses |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Public | — | `200` `{"status": "ok"}` | — |

### Authentication

| Method | URL | Auth / Role | Request Body | Success Response | Error Responses |
|---|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `{name, email, password (8–128 chars)}` | `201` `UserResponse` (`id, name, email, role="USER", created_at`) | `409` duplicate email, `422` validation |
| `POST` | `/api/auth/login` | Public | `{email, password}` | `200` `{access_token, token_type: "bearer"}` | `401` invalid credentials, `422` validation |
| `GET` | `/api/auth/me` | Authenticated | — | `200` `UserResponse` | `401` missing/invalid/expired token |
| `GET` | `/api/auth/admin-only` | `ADMIN` | — | `200` `UserResponse` | `401`, `403` insufficient role |

### Events & Media

| Method | URL | Auth / Role | Params / Body | Success Response | Error Responses |
|---|---|---|---|---|---|
| `GET` | `/api/events` | Authenticated | — | `200` `list[EventResponse]` (active, `event_date >= now`) | `401` |
| `GET` | `/api/events/search` | Authenticated | Query: `name, venue, category, start_date, end_date, min_price, max_price` | `200` `list[EventResponse]` | `401`, `422` invalid range/types |
| `GET` | `/api/events/admin` | `ADMIN` | — | `200` `list[EventResponse]` (all upcoming, past, active, inactive) | `401`, `403` |
| `POST` | `/api/events` | `ADMIN` | `EventCreateRequest` (`event_code, name, venue, category, event_date, ticket_price >= 0, available_seats > 0`, optional details & `image_url`) | `201` `EventResponse` | `401`, `403`, `409` duplicate code, `422` |
| `PUT` | `/api/events/{event_id}` | `ADMIN` | `EventUpdateRequest` (`available_seats >= 0`, `<= total_seats` if set) | `200` `EventResponse` | `401`, `403`, `404`, `409` duplicate code, `422` |
| `DELETE` | `/api/events/{event_id}` | `ADMIN` | — | `204 No Content` | `401`, `403`, `404`, `409` bookings exist |
| `POST` | `/api/events/{event_id}/add-seats` | `ADMIN` | `{seats: StrictInt > 0}` | `200` `EventResponse` | `401`, `403`, `404`, `422` |
| `POST` | `/api/events/upload-image` | `ADMIN` | `multipart/form-data` (`file`: JPG/PNG/WebP, `<= 5 MB`) | `201` `{"image_url": "/uploads/events/<uuid>.<ext>"}` | `400` invalid type/empty, `401`, `403`, `413` > 5 MB |

### Bookings & Cancellation

| Method | URL | Auth / Role | Request Body | Success Response | Error Responses |
|---|---|---|---|---|---|
| `POST` | `/api/bookings/` | Authenticated | `{event_id, quantity: StrictInt > 0}` | `201` `BookingResponse` (with nested `event` summary) | `400` inactive/past/invalid qty, `401`, `404`, `409` insufficient seats, `422` |
| `POST` | `/api/events/{event_id}/book` | Authenticated | `{tickets: StrictInt > 0}` | `201` `BookingResponse` | Same as `POST /api/bookings/` |
| `GET` | `/api/bookings/me` | Authenticated | — | `200` `list[BookingResponse]` (caller's bookings, newest first) | `401` |
| `GET` | `/api/bookings/` | Authenticated | — | `200` `list[BookingResponse]` (caller's bookings) | `401` |
| `GET` | `/api/bookings/{booking_id}` | Owner or `ADMIN` | — | `200` `BookingResponse` | `401`, `403`, `404` |
| `POST` | `/api/bookings/{booking_id}/cancel` | Booking Owner | — | `200` `BookingResponse` (`booking_status = "CANCELLED"`) | `401`, `403` non-owner, `404`, `409` already cancelled or started |

---

## 12. Booking & Cancellation Workflows & Business Rules

### Booking Workflow
1. Authenticated user selects `quantity` in `BookingModal` and submits `POST /api/bookings/`.
2. `booking_service.create_booking()` acquires `SELECT ... FOR UPDATE` on the `Event` row.
3. Validates existence (`404`), `is_active` (`400`), `event_date > now(UTC)` (`400`), and `available_seats >= quantity` (`409`).
4. Computes `unit_price = event.ticket_price` and `total_amount = (unit_price * quantity).quantize(0.01)` strictly on the backend.
5. Decrements `event.available_seats`, inserts `Booking` (`CONFIRMED`) with unique `BKG-...` reference retry (up to 5 attempts via nested savepoints), and commits atomically.

### Cancellation Workflow
1. Owner requests `POST /api/bookings/{booking_id}/cancel` from `/bookings`.
2. `booking_service.cancel_booking()` acquires row locks in canonical order: `Event` (`FOR UPDATE`) then `Booking` (`FOR UPDATE`).
3. Enforces `booking.user_id == current_user.id` (`403` even for non-owner admins), rejects `CANCELLED` bookings (`409`), and rejects events where `event.event_date <= now(UTC)` (`409`).
4. Updates `booking_status = CANCELLED`, increments `event.available_seats += booking.quantity`, preserves original booking history and price snapshot, and commits atomically.

### Core Business Rules
- Public registration can only create `USER` accounts.
- `event_code` is unique across all events on both create and update.
- Events with existing bookings return `409 Conflict` on deletion.
- Venue search matches across `venue`, `city`, and `venue_address`.
- Backend rejects negative/zero ticket quantities, negative prices, `end_time <= start_time`, and `available_seats > total_seats`.

---

## 13. Local Setup & Installation

### Prerequisites
- **Python**: `3.13+` (verified with `3.13.5`)
- **Node.js & npm**: Node `20+` (verified with `v20.13.1`, npm `10.8.0`)
- **PostgreSQL**: Local PostgreSQL instance running on port `5432`

### 1. Environment Configuration
Copy `.env.example` to `.env` in the repository root and replace placeholder values with your local settings:

```powershell
Copy-Item .env.example .env
```

Review [.env.example](.env.example) for required variables (`POSTGRES_*`, `DATABASE_URL`, `JWT_SECRET_KEY`, `SEED_ADMIN_*`, `CORS_ORIGINS`, `VITE_API_BASE_URL`). Never commit `.env` or real secrets.

### 2. PostgreSQL Database Setup
Create both the development and test databases:

```sql
CREATE DATABASE event_booking_db;
CREATE DATABASE event_booking_test_db;
```

### 3. Backend Setup, Migrations & Seeding
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
```

Optional development utilities (run from `backend/`):
```powershell
# Provision development ADMIN user from SEED_ADMIN_* environment variables
.\.venv\Scripts\python.exe -m app.cli.seed_admin

# Idempotently seed 12 demo events with sample posters across 12 categories
.\.venv\Scripts\python.exe -m app.cli.seed_sample_events
```

Start the FastAPI backend:
```powershell
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

### 4. Frontend Setup & Startup
```powershell
cd frontend
npm install
npm run dev
```

Access the application at `http://localhost:5173`.

---

## 14. Running Tests & Verification Results

```powershell
# Backend tests + schema drift check (from backend/)
.\.venv\Scripts\pytest.exe -v
.\.venv\Scripts\alembic.exe check

# Frontend tests + production build (from frontend/)
npm run test
npm run build
```

Latest verified results (full details in [docs/TEST_REPORT.md](docs/TEST_REPORT.md)):
- **Backend Pytest**: **82 passed in 40.44s** (`0` failed, `0` skipped) against real PostgreSQL (`event_booking_test_db`), including concurrency & transaction rollback suites.
- **Alembic Check**: `eb732580c96a (head)` — `No new upgrade operations detected.`
- **Frontend Vitest**: **12 passed (12)** files, **44 passed (44)** tests (`44.31s`).
- **Frontend Build**: `tsc -b && vite build` succeeded cleanly in `33.61s` (`0` errors).
- **Live Browser E2E (Playwright Chromium `147.0.7727.15`)**: Verified registration, login, 12 seeded events + poster loading, `EventDetailsModal`, booking + cancellation restoration, Admin console/forms, and desktop (`1440x900`) + mobile (`375x812`) zero horizontal overflow with zero console/page/5xx errors.

---

## 15. Security Considerations

- Passwords are hashed with **Argon2id** (`argon2-cffi`); plaintext passwords and hashes are omitted from logs and API responses.
- JWT authentication enforces configurable `JWT_SECRET_KEY`, `HS256` signing, and required `sub` / `exp` claims.
- All event write, image upload, and seat-top-up routes verify `ADMIN` role on the backend; booking retrieval and cancellation enforce ownership on the backend.
- Image uploads inspect file header **magic bytes** (not file extensions alone), enforce a **5 MB** size cap, and write fresh UUID filenames.
- **Trade-off**: JWTs are stored in `localStorage` for SPA persistence without cookies; this is susceptible to XSS if untrusted scripts execute, mitigated by avoiding `dangerouslySetInnerHTML` and relying on React output escaping.

---

## 16. Known Limitations

- **No `GET /api/events/{event_id}` endpoint**: Deep-linked `/events/:eventId` resolves event metadata via route state or fallback listing against `/api/events`.
- **Read-only `is_active` flag**: No backend toggle endpoint exists to activate/deactivate events; `is_active` is shown read-only in Admin Console.
- **Stateless JWT logout**: Client logout removes the JWT from `localStorage`; there is no server-side token revocation blocklist.
- **UTC day boundary date filtering**: `From Date` and `To Date` filters query `T00:00:00Z` to `T23:59:59Z`.
- **Local disk poster storage**: Posters are saved to `backend/uploads/events/`, suited for single-node local deployment rather than multi-instance ephemeral containers.

---

## 17. Future Improvements

- Add dedicated `GET /api/events/{event_id}` and `PATCH /api/events/{event_id}/status` backend endpoints.
- Move uploaded posters to object storage (e.g., S3 / Cloud Storage) and use `HttpOnly` refresh/access cookies with server-side revocation.
- Add pagination on event and booking lists and localize date-picker boundaries to the user's timezone offset.

---

## My AI Usage

### AI Tools Used
- **Antigravity AI coding assistant (Gemini)** configured with repository rules in [AGENTS.md](AGENTS.md).
- **Playwright + headless Chromium (`147.0.7727.15`)** automated browser verification executed locally against the running stack.

### How AI Was Used Across the Assessment
1. **Requirements Analysis & Planning**: Analyzed the Incubyte assessment requirements alongside `AGENTS.md` to plan Phases 1–8 incrementally, author [FRONTEND_API_MAPPING.md](docs/FRONTEND_API_MAPPING.md), and audit schema/API alignment before coding.
2. **Backend & Frontend Implementation Assistance**: Helped scaffold SQLAlchemy 2.x models, Alembic migrations, FastAPI routers, Pydantic schemas, `SELECT ... FOR UPDATE` booking/cancellation services, magic-byte image upload validation, and modular React 19 + Tailwind CSS 4 components (adapting React Bits patterns including `SpotlightCard`, `BlurText`, `StarBorder`, `CountUp`, `AnimatedList`, `AnimatedContent`, `GradientText`, `ShinyText`, and `ClickSpark`).
3. **Architecture, UI & QA Auditing**: Assisted in auditing gaps such as missing admin past-event visibility (`GET /api/events/admin`), nested `BookingResponse.event` metadata for cancellation eligibility, venue/city search filtering, `EventDetailsModal` state preservation, dark-theme contrast, and responsive card/table breakpoints.
4. **Test Generation & Debugging**: Generated Pytest PostgreSQL integration and concurrency tests, Vitest + React Testing Library specs, and live Playwright E2E scripts; helped resolve test timeouts, jsdom stubs, Windows Chromium HTTP probes, and screenshot capture timing issues.
5. **Documentation Preparation**: Drafted architecture diagrams, test reports, README setup/API documentation, and structured phase summaries.

### Human Review, Verification & Final Decisions
- The developer configured PostgreSQL databases (`event_booking_db`, `event_booking_test_db`), supplied `.env` secrets outside version control, reviewed code and UI changes in browser sessions, and directed critical design corrections—including `BKG-...` collision savepoint retries, past-event booking blocking, INR Rupee pricing conversion, React Bits dark-theme/animation direction, and strict approval before Git commits.
- Every automated check (`pytest`, `alembic check`, `vitest run`, `vite build`, and Playwright browser captures) was executed after edits rather than assumed or extrapolated.
- Redacted Antigravity conversation transcripts are preserved in [prompts/](prompts/README.md); two brief later subagent probe logs (`chrome_devtools` availability checks) remain outside sandbox access, with their outcome captured in the main session transcript.

### Impact & Limitations of AI Assistance
Working inside a strict Red-Green-Refactor TDD workflow accelerated test authoring, cross-layer Pydantic/TypeScript consistency, and full-stack documentation while exposing realistic limitations—such as occasional jsdom/Windows environment quirks, test timeouts under parallel Vitest load, and requiring human visual/UI direction to refine currency units, spacing, and live Chrome verification.

---

## Author & Project Information

- **Author**: Alok Rana (`AlokRana01`)
- **Repository**: `incubyte-event-ticket-booking`
- **Assessment**: Incubyte Software Craftsperson Apprentice
