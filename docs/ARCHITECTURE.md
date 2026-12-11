# System Architecture (`docs/ARCHITECTURE.md`)

**Project:** Event Ticket Booking System (`incubyte-event-ticket-booking`)  
**Scope:** End-to-end architecture derived strictly from the implemented FastAPI backend, PostgreSQL schema, Alembic migrations, and React 19 + TypeScript SPA.

---

## 1. High-Level Architecture

The system follows a clean monolithic two-tier web architecture with strict separation between presentation, HTTP routing, schema validation, transactional domain services, and relational persistence:

```mermaid
flowchart LR
    Browser["User / Admin Browser (React 19 SPA)"]
    Axios["Axios apiClient (JWT Interceptor + Error Normalizer)"]
    FastAPI["FastAPI API Layer (/api/* + /uploads StaticFiles)"]
    Deps["Auth Dependencies (get_current_user, require_admin)"]
    Services["Service Layer (auth, event, booking, upload)"]
    Postgres["PostgreSQL (users, events, bookings)"]
    Disk["Local Disk Storage (backend/uploads/events & samples)"]

    Browser --> Axios
    Axios --> FastAPI
    FastAPI --> Deps
    Deps --> Services
    Services --> Postgres
    Services --> Disk
```

---

## 2. Frontend Architecture & Routing

The SPA (`frontend/src/`) uses React 19, Vite 6, Tailwind CSS 4, and React Router v7 with route-level code splitting (`React.lazy` + `Suspense`):

- **Global Providers (`App.tsx`)**: `BrowserRouter` -> `ToastProvider` -> `AuthProvider` -> `ClickSpark` (full-viewport canvas spark bursts with `prefers-reduced-motion` support) -> `AppRouter`.
- **Route Guards (`components/common/`)**:
  - `ProtectedRoute`: Checks `isAuthenticated` from `AuthContext` (hydrated on load via `GET /api/auth/me`); redirects unauthenticated visitors to `/login`.
  - `AdminRoute`: Requires `isAuthenticated` and backend-verified `user.role === 'ADMIN'`; redirects standard `USER` accounts to `/events` with an access warning.
- **API Communication (`services/apiClient.ts`)**:
  - Configured with `VITE_API_BASE_URL` (default `http://localhost:8000`).
  - Attaches `Authorization: Bearer <token>` on outgoing requests when a token exists in `localStorage`.
  - Handles `401 Unauthorized` responses for protected endpoints by clearing stored tokens and triggering React state logout (with an `isHandlingUnauthorized` guard to avoid redirect loops).
  - Normalizes FastAPI `detail` strings and Pydantic `422` validation field errors into structured `ApiError` objects (`utils/errorParser.ts`).
- **UI & Visualization**:
  - React Bits dark obsidian-violet theme (`#060010` canvas, `#0d071b` cards, `#271e37` borders) with `SpotlightCard`, `BlurText`, `StarBorder`, `CountUp`, `AnimatedList`, `AnimatedContent`, `GradientText`, `ShinyText`, and `ClickSpark`.
  - Indian Rupee (`INR` / `₹`) formatting via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.

---

## 3. Backend Layered Architecture

The FastAPI backend (`backend/app/`) separates responsibilities across clear layers:

1. **Routes (`app/api/routes/`)**: HTTP method bindings, status codes, dependency injection, and mapping domain exceptions (`400`, `401`, `403`, `404`, `409`, `413`). No SQL or business logic lives inside route handlers.
2. **Dependencies (`app/api/deps.py`)**: Extracts and validates HS256 Bearer JWTs (`get_current_user`), resolves the user from PostgreSQL, and enforces roles (`require_roles`, `require_admin`).
3. **Schemas (`app/schemas/`)**: Pydantic v2 request/response contracts (`EmailStr`, `StrictInt`, `Decimal`, UTC timestamp normalization, schedule order `end_time > start_time`, seat bound checks `available_seats <= total_seats`, and safe `image_url` validation).
4. **Services (`app/services/`)**:
   - `auth_service.py`: Email normalization, Argon2id hashing/verification, public `USER`-only registration, JWT issuance.
   - `event_service.py`: Event CRUD, unique `event_code` checks, upcoming & admin queries, multi-filter case-insensitive search (`name`, `venue`/`city`/`venue_address`, `category`, `start_date`, `end_date`, `min_price`, `max_price`), atomic `add_event_seats`, and `409` delete protection when bookings reference an event.
   - `booking_service.py`: Atomic ticket reservation (`create_booking`), user booking history (`list_user_bookings`), owner/admin lookup (`get_booking_for_caller`), and atomic pre-event cancellation (`cancel_booking`).
   - `upload_service.py`: Image validation by magic bytes (JPEG, PNG, WebP), 5 MB size cap, and UUID filename storage under `backend/uploads/events/`.
5. **Models & Core (`app/models/`, `app/core/`)**: SQLAlchemy 2.x ORM models, PostgreSQL engine/session factory, `BaseSettings` `.env` configuration, and `argon2-cffi` + `PyJWT` security helpers.

---

## 4. Database Relationships

Schema migrations are managed via Alembic (`001fd0512a13` -> `9814501f7ac5` -> `3e6da9dd2e9a` -> `eb732580c96a`):

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places (ON DELETE RESTRICT)"
    EVENTS ||--o{ BOOKINGS : "receives (ON DELETE RESTRICT)"

    USERS {
        uuid id PK
        string name
        string email UK "indexed, normalized lowercase"
        string password_hash "Argon2id"
        enum role "USER | ADMIN"
        timestamptz created_at
    }

    EVENTS {
        uuid id PK
        string event_code UK "indexed"
        string name "indexed"
        text description "nullable"
        string venue "indexed"
        string venue_address "nullable"
        string city "nullable, indexed"
        string category "indexed"
        timestamptz event_date "indexed"
        time start_time "nullable"
        time end_time "nullable"
        numeric ticket_price "NUMERIC(10,2), >= 0"
        int total_seats "nullable, >= 0"
        int available_seats ">= 0"
        string image_url "nullable"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKINGS {
        uuid id PK
        string booking_reference UK "BKG-..., indexed"
        uuid user_id FK
        uuid event_id FK
        int quantity "> 0"
        numeric unit_price "NUMERIC(10,2), >= 0"
        numeric total_amount "NUMERIC(12,2), >= 0"
        enum booking_status "CONFIRMED | CANCELLED"
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## 5. Authentication & Session Flow

```mermaid
sequenceDiagram
    actor Client as Browser SPA
    participant API as FastAPI Auth Routes
    participant Sec as Security (Argon2id + PyJWT)
    participant DB as PostgreSQL

    Client->>API: POST /api/auth/register (name, email, password)
    API->>Sec: Hash password with Argon2id
    API->>DB: Insert User (forced role = USER)
    DB-->>API: User row (201 Created, no password_hash)

    Client->>API: POST /api/auth/login (email, password)
    API->>DB: Lookup normalized email
    API->>Sec: Verify Argon2id password hash
    Sec-->>API: Signed HS256 JWT (sub, role, iat, exp)
    API-->>Client: 200 OK { access_token, token_type: "bearer" }

    Client->>API: GET /api/auth/me (Authorization: Bearer JWT)
    API->>Sec: Decode & verify HS256 JWT (require sub, exp)
    API->>DB: Fetch User by UUID
    API-->>Client: 200 OK UserResponse (id, name, email, role, created_at)
```

---

## 6. Event Management & Poster Upload Flow

```mermaid
flowchart TD
    Admin["Admin User (/admin/events)"]
    Upload["POST /api/events/upload-image (require_admin)"]
    Magic["Inspect Magic Bytes (JPEG/PNG/WebP) & <= 5 MB"]
    SaveDisk["Write UUID file to backend/uploads/events/"]
    Form["EventFormModal (manual fields + preview + image_url)"]
    CreateEdit["POST /api/events or PUT /api/events/{id}"]
    EventsDB["PostgreSQL events table"]
    DeleteCheck["DELETE /api/events/{id} -> 409 Conflict if bookings exist"]
    SeatTopUp["POST /api/events/{id}/add-seats (SELECT ... FOR UPDATE)"]

    Admin --> Upload --> Magic --> SaveDisk --> Form
    Admin --> Form --> CreateEdit --> EventsDB
    Admin --> DeleteCheck --> EventsDB
    Admin --> SeatTopUp --> EventsDB
```

---

## 7. Transactional Booking & Concurrency Control

To prevent concurrent requests from overselling limited inventory, `create_booking()` acquires an explicit PostgreSQL row lock (`SELECT ... FOR UPDATE`) on the target event row:

```mermaid
sequenceDiagram
    participant C1 as User A Request
    participant C2 as Concurrent User B Request
    participant Svc as booking_service.create_booking
    participant PG as PostgreSQL (events & bookings)

    C1->>Svc: POST /api/bookings/ (event_id, quantity)
    C2->>Svc: POST /api/bookings/ (event_id, quantity)
    Svc->>PG: SELECT * FROM events WHERE id = :id FOR UPDATE (User A acquires lock)
    Note over PG: User B blocks until User A commits or rolls back
    Svc->>Svc: Verify active, event_date > now(UTC), available_seats >= qty
    Svc->>Svc: Compute unit_price & total_amount server-side
    Svc->>PG: Decrement event.available_seats -= qty
    Svc->>PG: SAVEPOINT + INSERT Booking (retry up to 5x on BKG ref collision)
    Svc->>PG: COMMIT transaction
    PG-->>C1: 201 Created BookingResponse (locks released)

    Note over PG: User B now reads updated available_seats
    Svc->>PG: Validate remaining available_seats >= User B qty
    alt Sufficient seats remain
        Svc->>PG: Decrement seats & INSERT Booking -> COMMIT
        PG-->>C2: 201 Created BookingResponse
    else Insufficient seats
        Svc->>PG: ROLLBACK transaction
        PG-->>C2: 409 Conflict ("Insufficient seats available")
    end
```

---

## 8. Booking Cancellation & Atomic Seat Restoration

`cancel_booking()` acquires PostgreSQL row locks in the **canonical order (`events` -> `bookings`)** matching `create_booking()` so concurrent booking and cancellation transactions cannot deadlock or restore seats twice:

```mermaid
sequenceDiagram
    actor Owner as Authenticated User
    participant API as POST /api/bookings/{id}/cancel
    participant Svc as booking_service.cancel_booking
    participant PG as PostgreSQL

    Owner->>API: Request cancellation
    API->>Svc: cancel_booking(db, booking_id, user_id)
    Svc->>PG: Lookup event_id -> Lock Event row (FOR UPDATE)
    Svc->>PG: Lock Booking row (FOR UPDATE)
    alt Booking missing
        Svc-->>API: 404 Not Found
    else Caller != booking.user_id
        Svc->>PG: ROLLBACK
        Svc-->>API: 403 Forbidden ("You can only cancel your own bookings.")
    else Already CANCELLED or event_date <= now(UTC)
        Svc->>PG: ROLLBACK
        Svc-->>API: 409 Conflict
    else Eligible CONFIRMED booking before event start
        Svc->>PG: Set booking_status = CANCELLED & event.available_seats += quantity
        Svc->>PG: COMMIT atomically (history & unit_price preserved)
        Svc-->>API: 200 OK Updated BookingResponse
    end
```
