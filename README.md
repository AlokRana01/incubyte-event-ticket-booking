# Event Ticket Booking System

Full-stack Event Ticket Booking System built for the Incubyte TDD Kata Assessment using FastAPI, SQLAlchemy 2.x, PostgreSQL, Alembic, Pytest, React 19, TypeScript, Vite, Tailwind CSS 4, Vitest, and React Testing Library.

---

## Problem Statement & Project Overview

Modern event ticketing platforms must let users discover upcoming events and book seats reliably without race conditions or overselling when concurrent requests target the same limited inventory, while enforcing backend authorization and owner-only cancellation rules.

This repository delivers:
1. A **FastAPI + PostgreSQL REST API** with Argon2id password hashing, HS256 JWT authentication, role-based access control (`USER`, `ADMIN`), transactional row-level locking (`SELECT ... FOR UPDATE`) for concurrent seat reservations, and atomic seat restoration on cancellation.
2. A **responsive React + TypeScript + Tailwind CSS 4 SPA** integrated directly with the live FastAPI backend, using route-level code splitting (`React.lazy` + `Suspense`) and customized React Bits UI components.

---

## Main Features

- **Authentication & RBAC (Phase 2)**:
  - Public registration (`POST /api/auth/register`) strictly creating `USER` accounts, login (`POST /api/auth/login`), and session hydration (`GET /api/auth/me`).
  - Argon2id password hashing, HS256 JWT tokens, and a development-only admin seed CLI (`python -m app.cli.seed_admin`).
- **Protected Event Management (Phase 3 + Admin Enhancements)**:
  - Unique `event_code`, timezone-aware `event_date`, `NUMERIC(10,2)` pricing, and inventory tracking.
  - Authenticated upcoming event listing (`GET /api/events`) and multi-filter search (`GET /api/events/search` by name, venue, category, date range, and price range).
  - Admin CRUD (`POST /api/events`, `PUT /api/events/{event_id}`, `DELETE /api/events/{event_id}` returning `409 Conflict` when bookings exist), seat capacity top-up (`POST /api/events/{event_id}/add-seats`), and complete admin listing (`GET /api/events/admin`) covering upcoming, past, active, and inactive events.
- **Transactional Booking Engine (Phase 4)**:
  - Concurrent-safe seat deduction via PostgreSQL `SELECT ... FOR UPDATE` on the target event row.
  - Server-side price calculation (`unit_price * quantity`), price snapshot persistence, unique `BKG-...` reference generation with savepoint retry on rare collision, past/inactive event rejection, and `BookingResponse.event` metadata summary.
- **Atomic Booking Cancellation & Inventory Restoration (Phase 5)**:
  - Owner-only cancellation (`POST /api/bookings/{booking_id}/cancel`) acquiring locks in canonical order (`events` -> `bookings`) to prevent deadlocks and double seat restoration.
  - Preserves cancelled records in booking history and rejects cancellations after an event starts or when already cancelled (`409 Conflict`).
- **Frontend SPA (Phase 6)**:
  - Protected & admin-guarded routes (`/events`, `/events/:eventId`, `/bookings`, `/admin/events`), search/filter controls with debouncing, live subtotal preview in `BookingModal`, My Bookings status tabs & cancellation dialog, Admin Event & Seat Management Console, and mobile-responsive navigation.
  - React Bits components adapted with `prefers-reduced-motion` support: `SpotlightCard`, `BlurText`, `StarBorder`, `CountUp`, and `AnimatedList`.

---

## Technology Stack

- **Backend**: Python 3.13, FastAPI, SQLAlchemy 2.x, Alembic, Pydantic v2, Argon2 (`argon2-cffi` / `pwdlib`), PyJWT, PostgreSQL (`psycopg`).
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), React Router v7, Axios, Lucide React, Motion.
- **Testing & Verification**: Pytest, HTTPX, Vitest, jsdom, React Testing Library, User Event, Playwright + headless Google Chrome.

---

## Architecture Overview

```text
incubyte-event-ticket-booking/
├── backend/
│   ├── alembic/                  # Database schema migrations
│   └── app/
│       ├── api/routes/           # auth, events, bookings, health FastAPI routers
│       ├── cli/                  # seed_admin development CLI
│       ├── core/                 # Settings, PostgreSQL engine/session, Argon2id & JWT security
│       ├── models/               # SQLAlchemy 2.x User, Event, Booking ORM models
│       ├── schemas/              # Pydantic request/response contracts
│       └── services/             # auth_service, event_service, booking_service business logic
├── frontend/
│   ├── src/
│   │   ├── components/           # common guards, layout, ui primitives, reactbits, domain modals/cards
│   │   ├── context/              # AuthContext, ToastContext
│   │   ├── hooks/                # useAuth, useToast, useDebounce
│   │   ├── pages/                # auth, events, bookings, admin, NotFoundPage
│   │   ├── routes/               # AppRouter with React.lazy code-splitting
│   │   ├── services/             # apiClient (Axios + JWT interceptors), auth/event/booking services
│   │   ├── types/                # TypeScript API types
│   │   └── utils/                # errorParser, eventStatus, formatters, tokenStorage
│   └── tests/                    # Vitest + React Testing Library integration specs
├── docs/                         # API compatibility matrix, Phase 6 reports
├── prompts/                      # Preserved Antigravity JSONL prompt/chat transcripts
└── screenshots/                  # Verified Chrome screenshots from live running app
```

### Database Relationships

```text
users (1) ────────< bookings >──────── (1) events
```

- **`users`**: `id` UUID PK, `name`, unique indexed `email`, `password_hash`, `role` (`USER` | `ADMIN`), `created_at`
- **`events`**: `id` UUID PK, unique `event_code`, `name`, `venue`, `category`, `event_date` (timestamptz), `ticket_price` `NUMERIC(10,2)`, `available_seats`, `is_active`, `created_at`, `updated_at`
- **`bookings`**: `id` UUID PK, unique `booking_reference`, `user_id` FK -> `users.id` (`RESTRICT`), `event_id` FK -> `events.id` (`RESTRICT`), `quantity`, `unit_price` `NUMERIC(10,2)`, `total_amount` `NUMERIC(12,2)`, `booking_status` (`CONFIRMED` | `CANCELLED`), `created_at`, `updated_at`

---

## Local Setup & Startup

### 1. Environment & PostgreSQL

1. Copy `.env.example` to `.env` in the repository root and set your PostgreSQL credentials, `JWT_SECRET_KEY`, and development `SEED_ADMIN_*` values.
2. Ensure PostgreSQL databases `event_booking_db` and `event_booking_test_db` exist:
   ```sql
   CREATE DATABASE event_booking_db;
   CREATE DATABASE event_booking_test_db;
   ```

### 2. Backend Installation & Startup (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

Optional development admin seed (reads `SEED_ADMIN_*` from `.env`, restricted to development environments):

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.cli.seed_admin
```

### 3. Frontend Installation & Startup (`frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Tests & Production Build

```powershell
# Backend (PostgreSQL integration + concurrency suite + schema verification)
cd backend
.\.venv\Scripts\pytest.exe -q
.\.venv\Scripts\alembic.exe check

# Frontend (Vitest + React Testing Library + TypeScript/Vite production build)
cd frontend
npm run test
npm run build
```

See [FRONTEND_API_MAPPING.md](docs/FRONTEND_API_MAPPING.md), [PHASE_6_COMPLETION_REPORT.md](docs/PHASE_6_COMPLETION_REPORT.md), and [PHASE_6_FINAL_SUBMISSION_REPORT.md](docs/PHASE_6_FINAL_SUBMISSION_REPORT.md) for full test counts, build output, and verification details.

---

## Application Screenshots

All screenshots below were captured in headless Google Chrome against the running FastAPI + PostgreSQL + Vite stack (see [screenshots/README.md](screenshots/README.md)):

### Authentication (`Login` & `Register`)
![Login Page](screenshots/01-login.png)
![Registration Page](screenshots/02-register.png)

### Events Dashboard & Event Details
![Events Dashboard](screenshots/03-events-dashboard.png)
![Event Details](screenshots/04-event-details.png)

### Booking Workflow & Confirmation
![Booking Modal](screenshots/05-booking-modal.png)
![Booking Confirmation](screenshots/06-booking-confirmation.png)

### My Bookings & Cancellation
![My Bookings](screenshots/07-my-bookings.png)
![Cancellation Confirmation](screenshots/08-cancellation-confirmation.png)

### Admin Console, Event Form & Seat Management
![Admin Dashboard](screenshots/09-admin-dashboard.png)
![Add Event Form](screenshots/10-admin-event-form.png)
![Add Seats Form](screenshots/11-admin-add-seats-form.png)

### Mobile Responsive Dashboard (`375x812`)
![Mobile Events Dashboard](screenshots/12-mobile-events-dashboard.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity AI coding assistant (Gemini)** inside the development workspace, configured with `AGENTS.md` project rules.
- **Playwright + Google Chrome** automated browser verification driven from the terminal during final submission checks.

### How AI Was Used Across the Assessment
1. **Requirements Analysis & Planning**: Parsed the Incubyte assessment PDF requirements alongside `AGENTS.md` rules to break delivery into phased backend and frontend milestones and document the full API contract in [FRONTEND_API_MAPPING.md](docs/FRONTEND_API_MAPPING.md).
2. **Backend & Frontend Implementation Assistance**: Assisted in scaffolding and implementing SQLAlchemy 2.x models, Alembic migrations, FastAPI routes, Pydantic schemas, transactional booking/cancellation services, and modular React + TypeScript + Tailwind CSS 4 components (adapting React Bits patterns such as `SpotlightCard`, `BlurText`, `StarBorder`, `CountUp`, and `AnimatedList`).
3. **Architecture & Integration Review**: Helped verify schema and API alignment between backend and frontend (for example, resolving admin full-event visibility via `GET /api/events/admin`, nesting `BookingResponse.event` metadata for past-booking cancellation checks, and ensuring explicit logout from `/admin/events` routes subsequent non-admin logins to `/events`).
4. **Test Generation & Debugging**: Generated Pytest PostgreSQL integration and concurrency tests (`SELECT ... FOR UPDATE` overselling and double-cancellation checks), Vitest + React Testing Library frontend tests, and diagnosed E2E issues (such as route-level bundle chunk sizing and sandbox proxy/`subprocess.PIPE` buffering during Chrome E2E verification).
5. **Documentation Preparation**: Drafted structured phase verification reports, API compatibility tables, screenshot checklists, and README documentation.

### Human Review, Verification & Final Decisions
- **Developer Direction & Approvals**: The developer supplied `.env` database credentials, PostgreSQL databases, repository setup, GitHub remote target, and strict phased review gates before every baseline/feature commit.
- **Critical Architectural Decisions**: Following developer review, we added retry handling for booking-reference collisions via savepoints, enforced past-event booking rejection, preserved `SELECT ... FOR UPDATE` lock ordering across booking and cancellation, restricted public registration to `USER` accounts, and added `GET /api/events/admin` plus nested `BookingResponse.event` metadata rather than exposing unauthenticated or mock fallbacks.
- **Independent Verification**: All claims in documentation were gated on actually executing `pytest`, `alembic check`, `vitest run`, `vite build`, and live Chrome Playwright flows. Raw Antigravity conversation transcripts are preserved in [`prompts/`](prompts/README.md) with only local OS home paths redacted per the assessment's AI usage policy.

### Reflection on Impact
Using an AI assistant within a strict Red-Green-Refactor TDD workflow accelerated boilerplate creation, edge-case test authoring, and cross-layer TypeScript/Pydantic alignment, while keeping correctness anchored in real PostgreSQL constraints, row-level locking tests, and end-to-end browser verification.

---

## Known Limitations

- **No `GET /api/events/{event_id}` endpoint**: Event Details resolves event data from React Router navigation state with fallback lookup against `/api/events` (or `/api/events/admin` for admins).
- **Read-only `is_active` status**: The backend has no event activation/deactivation endpoint; `is_active` is displayed as a read-only status badge in `/admin/events`.
- **Stateless JWT logout & `localStorage` trade-off**: Logout clears client-side auth state/token storage (`localStorage`), as no server-side token blocklist or `HttpOnly` cookie session endpoint exists; `localStorage` is vulnerable to XSS if untrusted scripts execute, mitigated by avoiding `dangerouslySetInnerHTML` and relying on React escaping.
- **Prompts final-turn timing**: `prompts/01-antigravity-main-session.jsonl` was exported before the final assistant response of Phase 6 Final Step; refresh it from `.system_generated/logs/transcript.jsonl` if the concluding assistant reply or subsequent commit turn is needed before final submission.
