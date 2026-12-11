# System Architecture Document
## Incubyte Event Ticket Booking System

**Architecture style:** Modular monolith  
**Delivery target:** 2-day assessment MVP

## 1. Architecture Decisions

| Layer | Choice | Rationale |
|---|---|---|
| Frontend | React + TypeScript + Vite | Fast development, typed UI contracts |
| Styling | Tailwind CSS | Consistent responsive styling without a large component framework |
| Backend | Python + FastAPI | Typed request/response validation and OpenAPI support |
| ORM | SQLAlchemy 2.x | Explicit relational models and transaction control |
| Migrations | Alembic | Versioned database schema |
| Database | PostgreSQL | Transactions, constraints, row-level locking |
| Authentication | JWT + secure password hashing | Stateless API authentication suitable for assessment |
| Backend tests | Pytest + HTTPX | Unit and API integration tests |
| Frontend tests | Vitest + React Testing Library | Component and user-flow testing |
| API documentation | FastAPI OpenAPI/Swagger | Testable API contract |

Avoid microservices, message queues, Redis, Kubernetes, and other infrastructure not justified by the MVP.

## 2. High-Level Components

```text
Browser
  |
  v
React + TypeScript + Tailwind
  |  HTTPS / JSON REST API
  v
FastAPI Application
  |-- Authentication and authorization
  |-- Event catalogue and administration
  |-- Booking and cancellation services
  |-- Validation and error mapping
  |
  v
SQLAlchemy + Alembic
  |
  v
PostgreSQL
```

## 3. Backend Module Boundaries

Suggested structure:

```text
backend/
  app/
    main.py
    core/
      config.py
      security.py
      dependencies.py
      errors.py
    db/
      session.py
      base.py
    models/
      user.py
      event.py
      booking.py
    schemas/
      auth.py
      event.py
      booking.py
    api/
      routes/
        auth.py
        events.py
        bookings.py
    services/
      auth_service.py
      event_service.py
      booking_service.py
    repositories/        # Add only if it improves clarity
    tests/
  alembic/
  alembic.ini
  pyproject.toml or requirements.txt
  .env.example
```

Keep booking rules in a service layer rather than embedding complex transactions in route handlers.

## 4. Frontend Structure

```text
frontend/
  src/
    app/
      App.tsx
      routes.tsx
    components/
      layout/
      ui/
      events/
      bookings/
    pages/
      EventListPage.tsx
      EventDetailsPage.tsx
      LoginPage.tsx
      RegisterPage.tsx
      MyBookingsPage.tsx
      AdminEventsPage.tsx
      NotFoundPage.tsx
    services/
      api.ts
      auth.ts
      events.ts
      bookings.ts
    hooks/
    types/
    styles/
    tests/
```

Use a small, consistent component set. Do not build a custom design system for this assessment.

## 5. Data Model and Relationships

```text
User 1 -------- * Booking * -------- 1 Event
```

- One user can have many bookings.
- One event can have many bookings.
- Each booking belongs to exactly one user and one event.
- Store ticket price and total as immutable booking snapshots.
- Store money as PostgreSQL `NUMERIC`, with explicit decimal handling.
- Use foreign keys and appropriate indexes.

Capacity may be represented as `total_seats` plus an atomic `seats_reserved` counter, or derived from active bookings. For the two-day implementation, a counter can be efficient but must be updated in the same transaction as booking status. Add a database check constraint that reserved seats are not negative or greater than capacity.

## 6. Booking Transaction and Concurrency

Booking creation must be a single database transaction:

1. Load and lock the target event row (`SELECT ... FOR UPDATE`) or perform a conditional atomic update.
2. Verify the event is upcoming and bookable.
3. Verify requested quantity and remaining capacity.
4. Read the current ticket price from the database.
5. Insert booking with quantity, unit-price snapshot, total snapshot, and confirmed status.
6. Increase reserved capacity or ensure derived inventory reflects the new booking.
7. Commit.
8. Return the persisted booking representation.

If any step fails, roll back the entire transaction. Do not calculate availability only in the frontend or rely on a preflight availability check.

Cancellation transaction:

1. Load booking and event under appropriate lock.
2. Verify the authenticated user owns the booking.
3. Verify status is `CONFIRMED`.
4. Verify current time is before event start.
5. Transition to `CANCELLED`.
6. Decrease reserved capacity exactly once.
7. Commit.

Use conditional status updates or row locks to prevent duplicate cancellation from restoring inventory twice.

## 7. API and Data Flow

- Frontend calls FastAPI JSON endpoints.
- FastAPI validates request schemas.
- Authentication dependency validates JWT and loads the user.
- Authorization dependencies/services check role and ownership.
- Service layer executes business rules and transactional persistence.
- Response schemas expose only safe fields.
- FastAPI publishes OpenAPI documentation.

Suggested endpoints are defined in `02-SRS-Requirements.md`.

## 8. Authentication Strategy

- Hash passwords with Argon2id or bcrypt.
- Issue short-lived signed JWT access tokens.
- Store signing secrets in environment variables.
- Validate token signature, expiry, and required claims.
- Derive actor identity and role from verified claims and/or database state.
- Never accept role or owner identity as authoritative from request bodies.
- For an assessment MVP, document logout semantics clearly. If using stateless access tokens, logout on the client removes the token but does not revoke a copied token before expiry. A server-side denylist/refresh-token system is not required unless the assessment demands it.

## 9. Configuration and Secrets

Use environment variables for:
- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `JWT_ALGORITHM`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `CORS_ORIGINS`
- `ENVIRONMENT`

Commit `.env.example` with placeholders only. Do not commit `.env`, credentials, or production secrets.

## 10. Security Controls

- Validate all inputs with Pydantic schemas.
- Use ORM/parameterized queries.
- Apply server-side authentication, role, and ownership checks.
- Use restrictive CORS origins.
- Do not expose stack traces to clients.
- Keep password hashes and token material out of API responses/logs.
- Use HTTPS outside local development.
- Add basic authentication rate limiting only if core work is complete.
- Review dependencies and avoid unnecessary packages.

## 11. Deployment and Operations

For assessment delivery:
- Provide local run instructions for frontend and backend.
- Provide PostgreSQL setup instructions or a documented local database configuration.
- Include migrations and seed/admin creation instructions.
- Add health endpoint such as `GET /health`.
- Log unexpected errors with request context while excluding secrets and sensitive data.
- Deployment to a public cloud is secondary to a reliable local demonstration unless explicitly required by the assessment.

## 12. Monitoring and Scalability

MVP monitoring:
- Application startup and database connection logs.
- Structured error logging.
- Health check.
- Test suite and migration checks.

The modular monolith can scale vertically for assessment workloads. If future demand justifies it, add caching for public event reads and background jobs for notifications, but neither belongs in the MVP.

## 13. Architecture Risks

| Risk | Control |
|---|---|
| Race condition in seat allocation | Row lock/atomic update inside transaction |
| Inconsistent booking status and inventory | Single transaction and state-transition tests |
| JWT misuse | Strong secret, expiry, strict validation |
| Schema drift | Alembic migrations |
| Frontend-only authorization | Backend dependencies and object-level checks |
| Over-engineering under deadline | Modular monolith; defer optional infrastructure |
