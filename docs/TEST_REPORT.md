# Comprehensive Test & Verification Report (`docs/TEST_REPORT.md`)

**Project:** Event Ticket Booking System (`incubyte-event-ticket-booking`)  
**Verification Date:** 2026-12-11  
**Environment:** Windows, Python `3.13.5`, Node.js `v20.13.1`, npm `10.8.0`, PostgreSQL (`event_booking_db` + `event_booking_test_db`), Google Chrome / Chromium (`147.0.7727.15`)

---

## 1. Testing Methodology

### Backend (`backend/tests/`)
- **Framework**: Pytest `8.4.2`, `pytest-asyncio`, and HTTPX `AsyncClient` (`ASGITransport`).
- **Real PostgreSQL Integration**: Tests execute against an actual PostgreSQL database (`event_booking_test_db` configured via `conftest.py`) with Alembic schema setup and table truncation isolation between tests—no in-memory SQLite or mock database substitutes are used.
- **Concurrency Testing**: Multi-threaded HTTP and SQLAlchemy thread-barrier tests validate PostgreSQL `SELECT ... FOR UPDATE` row locking for simultaneous bookings and simultaneous cancellations.

### Frontend (`frontend/tests/` & `frontend/src/App.test.tsx`)
- **Framework**: Vitest `3.2.7`, jsdom `26.0.0`, React Testing Library `16.3.0`, and `@testing-library/user-event` `14.6.15`.
- **Scope**: Unit tests for formatters/interceptors/React Bits UI components and full React component integration tests (routing, auth guards, search/filter debouncing, floating `EventDetailsModal`, `BookingModal`, My Bookings & cancellation, and Admin Event/Image/Seat modals) using mocked service responses (`vi.mock`) and real component state.

### Live Browser & HTTP E2E Verification
- **Playwright + Headless Chromium (`147.0.7727.15`)** executed live against running FastAPI (`http://127.0.0.1:8000` -> PostgreSQL `event_booking_db`) and Vite (`http://localhost:5173`) servers to verify real registration, login, 12 seeded events & poster images (`naturalWidth > 0`), desktop (`1440x900`) and mobile (`375x812`) zero-overflow rendering, floating event details modal, ticket booking + confirmation reference, My Bookings + cancellation restoration, and Admin console modals.

---

## 2. Automated Test Commands & Current Results

### Backend Suite & Migration Schema Check
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
.\.venv\Scripts\alembic.exe current
.\.venv\Scripts\alembic.exe check
```

| Test File | Passed | Failed | Skipped | Focus Areas Covered |
|---|---:|---:|---:|---|
| `tests/test_auth.py` | 15 | 0 | 0 | Registration, duplicate/invalid email, missing fields, Argon2id hashing, login success/failure, missing/invalid/expired JWT, USER role enforcement, admin RBAC |
| `tests/test_events.py` | 23 | 0 | 0 | Admin create/update/delete, duplicate `event_code` (`409`), USER/anonymous blocks (`401`/`403`), missing ID (`404`), upcoming vs past/inactive filtering, admin all-events list, search (`name`, `venue`/`city`/`venue_address`, `category`, date range, price range, combined filters), DB check constraints |
| `tests/test_bookings.py` | 21 | 0 | 0 | Successful booking (`/api/bookings/` & `/api/events/{id}/book`), `404`/inactive/past/invalid quantity/insufficient inventory rejections, server price calculation & snapshot persistence, delete conflict (`409`), booking history & ownership, nested past-event metadata, admin add-seats, thread & HTTP concurrency oversell prevention, rollback & `BKG-` collision retry |
| `tests/test_booking_cancellation.py` | 12 | 0 | 0 | Single/multi-ticket restoration, `404`/`401`/`403` non-owner/admin rejection, `409` double-cancel & post-start rejection, history & price preservation, rollback on failure, concurrent thread & HTTP cancellation + mixed booking/cancellation capacity invariant |
| `tests/test_event_details_and_uploads.py` | 6 | 0 | 0 | Full manual event details CRUD, time/seat/URL validation, JPG/PNG/WebP image upload + static serving, unauthorized/invalid/oversized upload rejections, `total_seats` update on add-seats, idempotent 12-event seed CLI |
| `tests/test_seed_admin.py` | 4 | 0 | 0 | Dev-only admin seed guard, required env creds, idempotent Argon2id admin creation, non-escalation of existing USER |
| `tests/test_health.py` | 1 | 0 | 0 | `GET /api/health` returns `200 OK` (`{"status":"ok"}`) |
| **Total Backend** | **82** | **0** | **0** | **82 passed in 40.44s** |

- **Alembic Current Revision**: `eb732580c96a (head)`
- **Alembic Schema Check**: `No new upgrade operations detected.`

### Frontend Suite & Production Build
```powershell
cd frontend
npm run test
npm run build
```

| Test File | Tests | Passed | Failed | Focus Areas Covered |
|---|---:|---:|---:|---|
| `src/App.test.tsx` | 1 | 1 | 0 | Root render with `ClickSpark`, navigation, and default sign-in route |
| `tests/apiClient.test.ts` | 4 | 4 | 0 | Base URL, Bearer JWT attachment, error normalization, 401 redirect loop guard |
| `tests/AuthContext.test.tsx` | 3 | 3 | 0 | Login hydration, USER registration without escalation, clean logout |
| `tests/authPages.test.tsx` | 3 | 3 | 0 | Login & Register field validation, password visibility toggle, API error display |
| `tests/routingAndNavbar.test.tsx` | 4 | 4 | 0 | ProtectedRoute, AdminRoute USER rejection, Admin navbar links, NotFoundPage |
| `tests/eventsDashboard.test.tsx` | 5 | 5 | 0 | Upcoming events loading, sold-out/started button disabling, multi-filter search & clearing, inverted date error & retry, floating `EventDetailsModal` preserving search state, direct `/events/:eventId` navigation |
| `tests/bookingWorkflow.test.tsx` | 2 | 2 | 0 | `BookingModal` `₹` total preview, quantity validation, booking confirmation, duplicate submit & conflict handling |
| `tests/bookingsAndCancellation.test.tsx` | 3 | 3 | 0 | Booking list, `CONFIRMED`/`CANCELLED` filter tabs, eligibility enforcement, cancellation & `409` handling |
| `tests/adminConsole.test.tsx` | 2 | 2 | 0 | Admin dashboard metrics/listing, add event (`409` code error), edit event, add seats, `409` delete conflict |
| `tests/eventDetailsAndImageUpload.test.tsx` | 5 | 5 | 0 | Manual event fields + poster upload/preview/replace/remove, invalid/oversized client rejection, fallback rendering without image |
| `tests/uiComponents.test.tsx` | 5 | 5 | 0 | Button loading state, Badge variants, Input `aria-invalid`, Modal Escape/close, INR `formatCurrency` (`₹1,00,000.00`) |
| `tests/uiEnhancements.test.tsx` | 7 | 7 | 0 | Topic filter pills/removal chips, `AddSeatsModal` preview, `GradientText`, `ShinyText`, `ClickSpark`, `AnimatedContent`, dark theme surfaces, `Modal` `size="lg"`, `StarBorder`, `AdminEventTable` tablet grid |
| **Total Frontend** | **44** | **44** | **0** | **12 test files passed, 44 tests passed in 44.31s** |

- **Production Build (`tsc -b && vite build`)**: **Succeeded** in `33.61s` (`2803 modules transformed`, `0` TypeScript errors, largest app chunk `473.95 kB` / gzip `159.14 kB`).

---

## 3. Live Browser & HTTP Verification Summary

- **Live Playwright Run (`1440x900` & `375x812`)**:
  - Exercised registration -> sign-in -> 12-event discovery -> floating `EventDetailsModal` -> booking `2` tickets (`₹2,998.00`) -> `BKG-...` confirmation -> My Bookings -> cancellation restoration (`183 -> 185`) -> admin dashboard & event/seat modals.
  - Observed `body_bg=rgb(6, 0, 16)`, `broken_imgs=[]` (all 12 sample posters loaded), `overflow_desktop=False`, `overflow_mobile=False`, `console_errors=[]`, `page_errors=[]`, and `server_errors=[]`.
- **Live HTTP Endpoint Probe**:
  - `GET /api/health` -> `200`, `GET /api/events` (unauthenticated) -> `401`, `GET /uploads/samples/technology-conference.png` -> `200`, `GET http://localhost:5173/` -> `200`.

---

## 4. Remaining Known Issues & Notes

1. **Automated vs Manual Testing Distinction**:
   - All `82` backend tests run directly against PostgreSQL; all `44` frontend Vitest specs mock network calls (`axios` services) to test UI/state behavior deterministically; live multi-page UI + DB integration was verified via Playwright Chromium.
   - Because the `chrome_devtools` MCP connection was unavailable after an earlier IDE restart, standalone MCP Chrome DevTools sessions were not used—Playwright Chromium (`147.0.7727.15`) executed the live browser checks instead.
2. **UTC Day Boundaries in Date Filter**:
   - `EventsPage` converts `From Date` / `To Date` inputs to `T00:00:00Z` / `T23:59:59Z` UTC rather than local timezone midnight offsets.
3. **Read-Only Event Active Flag**:
   - No backend endpoint exists to toggle `is_active`; admins view `Active`/`Inactive` status read-only in `/admin/events`.
