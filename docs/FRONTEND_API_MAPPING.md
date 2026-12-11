# Frontend ↔ Backend API Compatibility Matrix

**Project:** `incubyte-event-ticket-booking`  
**Verified Against:** FastAPI backend (`backend/app/api/routes/*`, `backend/app/schemas/*`, `backend/app/core/config.py`)  
**API Base URL:** `VITE_API_BASE_URL` (default `http://localhost:8000`)  
**CORS Allowlist:** `CORS_ORIGINS` (default `http://localhost:5173`)

---

## 1. Error Response Format & Auth Header Convention

- **Authentication Header:** `Authorization: Bearer <access_token>`
- **Standard Error Shape (FastAPI `HTTPException`):**
  ```json
  { "detail": "Human-readable error message" }
  ```
- **Validation Error Shape (`422 Unprocessable Entity`):**
  ```json
  {
    "detail": [
      {
        "type": "value_error",
        "loc": ["body", "field_name"],
        "msg": "Validation message",
        "input": "..."
      }
    ]
  }
  ```

---

## 2. API Compatibility Matrix

| Frontend Feature | Backend Endpoint | Method | Auth Requirement | Request Payload / Query Params | Expected Success Response | Possible Error Responses | Frontend Handling Strategy |
|---|---|---|---|---|---|---|---|
| Health / Connectivity Check | `/api/health` | `GET` | Public | None | `200 OK`: `{ "status": "ok" }` | Network / `5xx` | Optional connectivity diagnostic; not blocking login. |
| User Registration | `/api/auth/register` | `POST` | Public | `{ "name": string (1..255, non-blank), "email": string, "password": string (8..128) }` | `201 Created`: `{ "id", "name", "email", "role": "USER", "created_at" }` | `409 Conflict` (duplicate email), `422` (invalid email/blank name/short password) | Client validation for required fields & password length; disable submit while pending; show inline field/banner errors; redirect to login or prompt sign-in on `201`. Never send `role`. |
| User Login | `/api/auth/login` | `POST` | Public | `{ "email": string, "password": string (1..128) }` | `200 OK`: `{ "access_token": string, "token_type": "bearer" }` | `401 Unauthorized` (`"Invalid email or password."`), `422` | Store JWT token, immediately fetch `GET /api/auth/me` to hydrate user identity and `role`, then navigate to Events Dashboard (`/events`). |
| Session Hydration / Current User | `/api/auth/me` | `GET` | Bearer JWT (`USER` or `ADMIN`) | None | `200 OK`: `{ "id", "name", "email", "role": "USER" \| "ADMIN", "created_at" }` | `401 Unauthorized` (missing/invalid/expired token) | Run on app boot when token exists; on `401`, clear token and redirect to `/login`. |
| Logout | *None (client-side)* | — | Authenticated | — | — | — | Clear JWT token and auth context state; redirect to `/login`. Document stateless JWT behavior. |
| List Upcoming Events | `/api/events` | `GET` | Bearer JWT (`USER` or `ADMIN`) | None | `200 OK`: `EventResponse[]` (active, `event_date >= now()`, sorted asc by `event_date`) | `401 Unauthorized` | Protected route only. Show loading skeletons, empty state if `[]`, and error retry banner. Keep `events` map for detail views & My Bookings enrichment. |
| Search & Filter Events | `/api/events/search` | `GET` | Bearer JWT (`USER` or `ADMIN`) | Query: `name?`, `venue?`, `category?`, `start_date?` (ISO), `end_date?` (ISO), `min_price?` (`>= 0`), `max_price?` (`>= 0`) | `200 OK`: `EventResponse[]` | `401 Unauthorized`, `422` (`start_date > end_date` or `min_price > max_price`) | Validate `min_price <= max_price` and `start_date <= end_date` before dispatch; debounce text search (`name`/`venue`) and trigger on filter submit/change; reset action calls `GET /api/events`. |
| View Event Details | *Derived from `/api/events` / `/api/events/search`* | — | Bearer JWT (`USER` or `ADMIN`) | — | Uses `EventResponse` | — | **No `GET /api/events/{id}` endpoint exists.** Pass event via router state with fallback lookup against `GET /api/events`; show fallback message if missing/past. |
| Book Tickets (Event-scoped) | `/api/events/{event_id}/book` | `POST` | Bearer JWT (`USER` or `ADMIN`) | `{ "tickets": integer (> 0) }` | `201 Created`: `BookingResponse` (`id`, `booking_reference`, `user_id`, `event_id`, `quantity`, `unit_price`, `total_amount`, `booking_status`, `created_at`, `updated_at`, `event` summary) | `400` (inactive or past event), `401`, `404` (missing event), `409` (`Insufficient seats available...`), `422` (non-positive/non-integer) | Primary booking action from event card/detail modal. Disable "Book" button when `available_seats === 0` or `new Date(event_date) <= new Date()`. Display estimated preview (`ticket_price * qty`) clearly as preview while displaying server `total_amount` & `booking_reference` on confirmation. Prevent double submission; refresh events on `201` and `409`. |
| Book Tickets (Booking-scoped alternative) | `/api/bookings/` | `POST` | Bearer JWT (`USER` or `ADMIN`) | `{ "event_id": UUID, "quantity": integer (> 0) }` | `201 Created`: `BookingResponse` | `400`, `401`, `404`, `409`, `422` | Equivalent backend handler to `/api/events/{id}/book`; frontend standardizes on `/api/events/{id}/book` (or `/api/bookings/`), never inventing custom pricing fields. |
| View My Bookings | `/api/bookings/me` | `GET` | Bearer JWT (`USER` or `ADMIN`) | None | `200 OK`: `BookingResponse[]` (newest first, includes `CONFIRMED` & `CANCELLED`, with nested `event`: `{ id, event_code, name, venue, category, event_date, is_active }`) | `401 Unauthorized` | Render full event metadata (`name`, `venue`, `category`, `event_date`) directly from `booking.event`, even for past or inactive events. Render `booking_reference`, `quantity`, `unit_price`, `total_amount`, `booking_status`, and timestamps. |
| View Single Booking Detail | `/api/bookings/{booking_id}` | `GET` | Bearer JWT (Owner or `ADMIN`) | None | `200 OK`: `BookingResponse` (with nested `event` summary) | `401`, `403` (not owner/admin), `404` (missing booking), `422` (invalid UUID) | Optional detail drawer/route; handle `403`/`404` gracefully with back navigation. |
| Cancel Own Booking | `/api/bookings/{booking_id}/cancel` | `POST` | Bearer JWT (**Booking owner only**) | None (empty body) | `200 OK`: `BookingResponse` with `booking_status: "CANCELLED"` | `401`, `403` (non-owner, including non-owner `ADMIN`), `404`, `409` (already cancelled or event already started) | Show "Cancel" button only when `booking_status === "CONFIRMED"` and `new Date(booking.event.event_date) > new Date()`. Confirm intent before POST, disable button while pending, update booking status and refresh event inventory on `200`. Handle `409` cleanly. |
| Admin: List All Events | `/api/events/admin` | `GET` | Bearer JWT (`ADMIN` only) | None | `200 OK`: `EventResponse[]` (all upcoming, past, active, and inactive events ordered descending by `event_date`) | `401`, `403` | Used exclusively by Admin Dashboard (`AdminEventsPage`) to manage all events, including past/inactive ones. |
| Admin: Create Event | `/api/events` | `POST` | Bearer JWT (`ADMIN` only) | `{ "event_code", "name", "venue", "category", "event_date" (ISO), "ticket_price" (>= 0), "available_seats" (> 0) }` | `201 Created`: `EventResponse` | `401`, `403`, `409` (`Event code '...' already exists.`), `422` | Admin-guarded route + backend `ADMIN` enforcement. Surface `409` duplicate `event_code` directly on the `event_code` input; refresh events table on `201`. |
| Admin: Update Event | `/api/events/{event_id}` | `PUT` | Bearer JWT (`ADMIN` only) | `{ "event_code", "name", "venue", "category", "event_date" (ISO), "ticket_price" (>= 0), "available_seats" (>= 0) }` | `200 OK`: `EventResponse` | `401`, `403`, `404`, `409` (duplicate `event_code`), `422` | Pre-fill modal/form from selected `EventResponse`. Note `available_seats >= 0` is allowed on update; surface `409`/`404` clearly. |
| Admin: Delete Event | `/api/events/{event_id}` | `DELETE` | Bearer JWT (`ADMIN` only) | None | `204 No Content` | `401`, `403`, `404`, `409` (`Cannot delete an event that has existing bookings.`) | Require confirmation modal before `DELETE`. Explicitly catch `409 Conflict` and display a clear explanation that events with existing bookings cannot be deleted. |
| Admin: Add Seats | `/api/events/{event_id}/add-seats` | `POST` | Bearer JWT (`ADMIN` only) | `{ "seats": integer (> 0) }` | `200 OK`: `EventResponse` | `401`, `403`, `404`, `422` | Inline modal/action per event row in Admin table; validate `seats >= 1` integer; update table row immediately on `200`. |

---

## 3. Verified Backend Capabilities & Remaining Constraints

1. **Resolved — Admin Complete Event Listing (`GET /api/events/admin`):**
   - Added `GET /api/events/admin` (protected by `require_admin`) returning all events (upcoming, past, active, and inactive) ordered descending by `event_date`, while keeping `GET /api/events` and `GET /api/events/search` strictly upcoming/active-only.
2. **Resolved — Booking Event Metadata (`BookingResponse.event`):**
   - Added `BookingEventSummary` (`id`, `event_code`, `name`, `venue`, `category`, `event_date`, `is_active`) to `BookingResponse` via `joinedload(Booking.event)`. My Bookings can reliably render event details and determine cancellation eligibility (`event_date > now()`) for both upcoming and past bookings.
3. **All Events Endpoints Require Authentication (`401` when logged out):**
   - `GET /api/events` and `GET /api/events/search` enforce `Depends(get_current_user)` per **Events (Protected)** in the assessment specification.
   - **Impact:** Unauthenticated visitors see the Login / Registration experience (with clear product overview) and are redirected to `/events` immediately upon authentication.
4. **No Event Activation / Deactivation Endpoint:**
   - `Event.is_active` exists in the database and `EventResponse`, but no API endpoint toggles `is_active` and `EventCreateRequest`/`EventUpdateRequest` do not accept `is_active`.
   - **Impact:** The Admin UI displays the `is_active` status badge on the Admin table but does **not** render a fake activate/deactivate toggle.
5. **Event Deletion With Bookings Returns `409 Conflict`:**
   - `DELETE /api/events/{event_id}` uses `RESTRICT` foreign-key behavior and maps `IntegrityError` to `409 Conflict`.
   - **Impact:** The Admin UI handles `409` cleanly with an informative error banner/toast without breaking table state.
6. **No Single-Event Detail Endpoint (`GET /api/events/{event_id}`):**
   - **Impact:** Frontend resolves event detail views from the fetched events list (`GET /api/events` or `GET /api/events/admin` for admins).
7. **No Server-Side Logout / Refresh Token Endpoint:**
   - **Impact:** Logout clears local auth storage and in-memory token/user state.
