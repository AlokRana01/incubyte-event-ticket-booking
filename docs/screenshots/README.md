# Application Screenshots (`docs/screenshots/`)

All screenshots in this folder were captured using headless Google Chrome (`158.0.8127.108`) driven by Playwright against the live FastAPI backend (`http://127.0.0.1:8000`) connected to PostgreSQL (`event_booking_test_db`) and the Vite frontend (`http://127.0.0.1:5173`), using representative demo data and zero exposed passwords or tokens.

| File | Viewport | Screen / Flow Captured |
|---|---|---|
| `01-login.png` | `1440x900` | Sign-in form (`/login`) |
| `02-register.png` | `1440x900` | User registration form (`/register`) |
| `03-events-dashboard.png` | `1440x900` | Authenticated Events Dashboard (`/events`) with KPIs, filters, Available & Sold Out cards |
| `04-event-details.png` | `1440x900` | Floating Event Details modal on the Events Dashboard |
| `05-booking-modal.png` | `1440x900` | Booking modal with quantity selection and estimated subtotal preview |
| `06-booking-confirmation.png` | `1440x900` | Booking confirmation dialog with server-generated `BKG-...` reference and total |
| `07-my-bookings.png` | `1440x900` | My Bookings page (`/bookings`) showing status tabs, reservation metadata, and Cancel Booking action |
| `08-cancellation-confirmation.png` | `1440x900` | Booking cancellation confirmation dialog |
| `09-admin-dashboard.png` | `1440x900` | Admin Event Management dashboard (`/admin/events`) showing upcoming/past/active/inactive KPIs and event table |
| `10-admin-event-form.png` | `1440x900` | Admin Add/Edit Event modal |
| `11-admin-add-seats-form.png` | `1440x900` | Admin Add Event Seats modal |
| `12-mobile-events-dashboard.png` | `375x812` | Mobile responsive Events Dashboard verified with zero horizontal overflow |
