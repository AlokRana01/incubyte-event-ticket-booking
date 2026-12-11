# Software Requirements Specification (SRS)
## Incubyte Event Ticket Booking System

**Version:** 1.0 | **Scope:** Assessment MVP

## 1. Purpose

This SRS defines testable functional and non-functional requirements for the Event Ticket Booking System. Requirement IDs should be referenced by implementation tasks and automated tests.

## 2. Actors and Permissions

| Actor | Permissions |
|---|---|
| Visitor | View and search public upcoming events; register; log in. |
| Customer | Visitor permissions plus create bookings, view own bookings, cancel own eligible bookings. |
| Administrator | Manage events and seat capacity; inspect/manage event records as required. |

A user must not gain administrator privileges by changing client-side data or request payloads.

## 3. Functional Requirements

### Authentication and Accounts
- **FR-AUTH-01:** The system shall allow a user to register with the required unique identity fields.
- **FR-AUTH-02:** The system shall reject registration when required fields are missing or invalid.
- **FR-AUTH-03:** The system shall store passwords using a modern adaptive password hash; plaintext passwords shall never be stored.
- **FR-AUTH-04:** The system shall authenticate valid credentials and issue a signed JWT with an expiry.
- **FR-AUTH-05:** The system shall reject invalid, expired, malformed, or revoked tokens where revocation is implemented.
- **FR-AUTH-06:** The system shall expose logout behavior appropriate to the chosen token strategy and document its limitations.
- **FR-AUTH-07:** The backend shall determine the current user from the verified token, not from a user ID supplied by the client.

### Event Discovery
- **FR-EVT-01:** The system shall list upcoming published events.
- **FR-EVT-02:** The system shall provide an event detail endpoint.
- **FR-EVT-03:** The system shall support search by event name.
- **FR-EVT-04:** The system shall support filters for venue, category, date, and ticket price.
- **FR-EVT-05:** The system shall validate filter values and combine supported filters predictably.
- **FR-EVT-06:** The system shall not allow booking of an event whose start time is in the past.

### Event Administration
- **FR-ADM-01:** An administrator shall be able to create an event with required fields.
- **FR-ADM-02:** An administrator shall be able to update event details.
- **FR-ADM-03:** An administrator shall be able to delete or deactivate an event according to referential-integrity and existing-booking rules.
- **FR-ADM-04:** An administrator shall be able to set total seat capacity.
- **FR-ADM-05:** The system shall reject capacity changes that make capacity lower than seats already committed to active bookings.
- **FR-ADM-06:** All event-management endpoints shall enforce administrator authorization server-side.

### Booking
- **FR-BKG-01:** Only an authenticated customer may create a booking.
- **FR-BKG-02:** The system shall accept a positive integer ticket quantity within the configured per-booking limit.
- **FR-BKG-03:** The system shall reject a booking when requested quantity exceeds available seats.
- **FR-BKG-04:** The system shall atomically reserve capacity and create a booking so concurrent requests cannot oversell.
- **FR-BKG-05:** The system shall calculate the total on the server using the event's current ticket price.
- **FR-BKG-06:** The system shall persist unit price and total price snapshots on the booking.
- **FR-BKG-07:** The system shall provide a booking confirmation response containing a booking identifier, event summary, quantity, price snapshot, total, and status.
- **FR-BKG-08:** A customer shall be able to list only their own bookings.
- **FR-BKG-09:** The system shall prevent duplicate or inconsistent booking writes when a request is retried, using an idempotency strategy where feasible.

### Cancellation
- **FR-CAN-01:** A customer shall be able to cancel only a booking they own.
- **FR-CAN-02:** The system shall allow cancellation only before the event start time.
- **FR-CAN-03:** The system shall reject cancellation for an already-cancelled booking.
- **FR-CAN-04:** A successful cancellation shall transition the booking status and restore reserved capacity atomically.
- **FR-CAN-05:** Repeated cancellation requests shall not restore capacity more than once.

## 4. Business Rules and State

Suggested booking states: `CONFIRMED`, `CANCELLED`. Add `PENDING` only if required by the assessment's defined workflow. Do not introduce payment-related states when payment is out of scope.

Allowed MVP transition:

```text
CONFIRMED ──cancel before event start──> CANCELLED
```

No transition is permitted from `CANCELLED` back to `CONFIRMED`.

Availability invariant:

`available_seats = total_capacity - seats_reserved_by_active_bookings`

The database transaction must preserve `0 <= available_seats <= total_capacity`.

## 5. Data Requirements

### User
- `id` (primary key)
- `name` or assessment-required display name
- `email` (unique, normalized)
- `password_hash`
- `role` (`CUSTOMER` or `ADMIN`)
- `created_at`, `updated_at`

### Event
- `id`
- `name`
- `description`
- `venue`
- `category`
- `starts_at` (timezone-aware)
- `ticket_price` (decimal, non-negative)
- `total_seats` (positive integer)
- `created_at`, `updated_at`
- Optional publication/status field if needed

### Booking
- `id`
- `user_id` (foreign key)
- `event_id` (foreign key)
- `quantity` (positive integer)
- `unit_price_snapshot` (decimal)
- `total_price_snapshot` (decimal)
- `status`
- `created_at`, `updated_at`
- Optional idempotency key

Use decimal/numeric types for money, never binary floating-point. Add indexes for event start time, event search/filter fields as justified, and booking user/event foreign keys.

## 6. Validation Requirements

- Trim and normalize user input where appropriate.
- Validate email format and uniqueness.
- Enforce password policy and safe password hashing.
- Reject negative, zero, fractional, non-numeric, or over-limit ticket quantities.
- Reject negative ticket prices and invalid seat capacities.
- Reject event start times that violate assessment rules for creation or booking.
- Validate pagination and filter ranges.
- Never trust client-supplied totals, price, role, user ID, or available-seat count.
- Return field-specific validation errors where possible.

## 7. API Contract (Suggested)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register customer |
| POST | `/api/auth/login` | Public | Authenticate |
| POST | `/api/auth/logout` | Authenticated | Logout/token handling |
| GET | `/api/events` | Public | List/search/filter upcoming events |
| GET | `/api/events/{event_id}` | Public | Event detail |
| POST | `/api/events` | Admin | Create event |
| PATCH | `/api/events/{event_id}` | Admin | Update event |
| DELETE | `/api/events/{event_id}` | Admin | Delete/deactivate event |
| POST | `/api/events/{event_id}/bookings` | Customer | Create booking |
| GET | `/api/bookings/me` | Customer | List own bookings |
| POST | `/api/bookings/{booking_id}/cancel` | Owner | Cancel eligible booking |

The implementation may refine endpoint naming, but must preserve the access rules and behaviors.

## 8. Authorization and Security

- Hash passwords with Argon2id or bcrypt using a maintained library.
- Sign JWTs with a strong secret or asymmetric key stored in environment configuration.
- Set token expiry and validate issuer/audience if configured.
- Keep secrets out of source control and logs.
- Enforce authentication and role checks in backend dependencies.
- Enforce object-level ownership for booking reads and cancellation.
- Use parameterized ORM/database operations.
- Apply request validation, safe error responses, and CORS allowlists.
- Use HTTPS in deployed environments.
- Avoid returning password hashes, token secrets, or internal exception traces.
- Apply rate limiting to authentication endpoints if time permits.

## 9. Error Handling

Use consistent JSON error responses, for example:

```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "The requested ticket quantity is not available."
  }
}
```

Suggested status codes:
- `400` malformed request or invalid business input
- `401` missing/invalid authentication
- `403` authenticated but not permitted
- `404` resource not found or not visible to caller
- `409` inventory conflict, duplicate action, or state conflict
- `422` schema validation failure (FastAPI default may be normalized)
- `500` unexpected server error with generic client message and logged details

## 10. Edge Cases to Test

1. Two users attempt to book the final seats concurrently.
2. Quantity is zero, negative, fractional, non-numeric, or over the per-booking cap.
3. Event begins between page load and booking submission.
4. Cancellation occurs exactly at or after event start.
5. A user guesses another user's booking ID.
6. Cancellation request is submitted twice or concurrently.
7. Admin reduces capacity below committed reservations.
8. Event price changes after a booking is created.
9. User token expires during a protected request.
10. Event is deleted while bookings reference it.
11. Empty search results and invalid filter ranges.
12. Database transaction fails midway through a booking/cancellation.

## 11. Non-Functional Requirements

- **NFR-PERF-01:** Common event-list and booking-history requests should respond within 500 ms under local assessment-scale data, excluding cold startup and network latency.
- **NFR-REL-01:** Booking and cancellation updates must be transactional.
- **NFR-SEC-01:** All protected operations must enforce server-side authentication and authorization.
- **NFR-DATA-01:** Foreign keys and database constraints shall protect referential and numeric integrity.
- **NFR-MAINT-01:** Business logic shall be separated from route handlers and persistence concerns.
- **NFR-TEST-01:** Critical business rules shall have automated unit/integration tests.
- **NFR-UX-01:** The UI shall provide clear loading, empty, validation, success, and failure feedback.
- **NFR-PORT-01:** Setup and test execution shall be documented and reproducible.

## 12. Acceptance and Traceability

Each FR must map to at least one automated test or documented manual test. Critical tests include booking success, insufficient inventory, concurrent inventory protection, owner-only cancellation, cancellation time boundary, duplicate cancellation, admin-only event CRUD, and price snapshot persistence.
