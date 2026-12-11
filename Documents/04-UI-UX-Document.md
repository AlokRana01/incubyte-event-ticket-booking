# UI/UX Document
## Incubyte Event Ticket Booking System

**Design direction:** Simple, modern, accessible, implementation-ready  
**Primary objective:** Make event discovery and ticket booking obvious, while keeping administrative actions separate.

## 1. UX Principles

1. Show relevant event information before asking users to sign in.
2. Make ticket availability and price understandable.
3. Keep booking steps short and predictable.
4. Explain validation failures in plain language.
5. Never imply a booking succeeded until the backend confirms it.
6. Keep admin controls separate from customer navigation.
7. Prioritize responsive layouts and keyboard accessibility over animation.

## 2. Information Architecture

### Public navigation
- Events
- Login
- Register

### Authenticated customer navigation
- Events
- My Bookings
- Account menu / Logout

### Administrator navigation
- Events
- Manage Events
- Account menu / Logout

Navigation visibility is a usability convenience only. The backend remains the authority for permissions.

## 3. Core User Journeys

### Journey A: Discover an Event
1. Visitor opens Events page.
2. Upcoming event cards load.
3. Visitor searches by name or applies venue/category/date/price filters.
4. Visitor opens event details.
5. Visitor sees date, venue, price, and availability.

### Journey B: Register and Book
1. Visitor selects Book Tickets.
2. If unauthenticated, redirect to login/register and preserve intended event destination.
3. Customer selects quantity.
4. UI displays an estimated total based on current event price.
5. Customer submits booking.
6. Backend validates and reserves seats transactionally.
7. UI displays confirmation only after successful API response.
8. Customer can open My Bookings.

### Journey C: Cancel Booking
1. Customer opens My Bookings.
2. Eligible confirmed booking shows Cancel action.
3. Customer confirms cancellation in a concise dialog.
4. Backend checks ownership, status, and event start time.
5. UI displays success and refreshed booking status, or a clear reason for rejection.

### Journey D: Admin Manages Events
1. Admin opens Manage Events.
2. Admin views event list and current capacity.
3. Admin creates or edits event details.
4. Form validates required fields.
5. Backend applies event and capacity rules.
6. UI confirms saved changes or displays field-level errors.

## 4. Screen Specifications

### 4.1 Events Listing
- Page title and short explanatory subtitle.
- Search input for event name.
- Filters: venue, category, date, minimum/maximum price.
- Event cards with event name, date/time, venue, category, ticket price, and available seats.
- Clear filters action.
- Pagination or a simple load-more pattern only if needed.

### 4.2 Event Details
- Event name and description.
- Date/time and venue.
- Category and ticket price.
- Availability indicator.
- Quantity selector with minimum 1 and maximum constrained by remaining availability and per-booking limit.
- Book Tickets primary action.
- Clear unavailable/past-event state.

### 4.3 Login
- Email and password fields.
- Submit button.
- Link to registration.
- Inline validation and generic invalid-credentials message.
- Loading state disables repeat submission.

### 4.4 Registration
- Required name/email/password fields according to the SRS.
- Password guidance.
- Inline field errors.
- Link to login.

### 4.5 My Bookings
- List of the signed-in user's bookings.
- Event, date, quantity, unit-price snapshot, total snapshot, status, and booking date.
- Cancel action only when the booking is confirmed and event has not started.
- Empty state with a link back to events.
- Do not expose another user's booking information.

### 4.6 Admin Event Management
- Table/list of events.
- Create Event action.
- Edit and delete/deactivate actions.
- Capacity and reserved/available counts.
- Form fields: name, description, venue, category, start date/time, ticket price, total seats.
- Explain capacity-change validation errors.
- Confirm destructive actions.

## 5. Reusable Components

- `AppShell` and responsive navigation
- `EventCard`
- `EventFilters`
- `SearchInput`
- `PriceDisplay`
- `AvailabilityLabel`
- `QuantitySelector`
- `FormField` with label, hint, and error
- `PrimaryButton` / `SecondaryButton`
- `StatusBadge`
- `BookingCard` or `BookingTable`
- `ConfirmDialog`
- `LoadingSkeleton`
- `EmptyState`
- `ErrorMessage` / `Toast`

Use semantic HTML and shared components where they reduce inconsistency. Avoid building components for one-off decorative elements.

## 6. Interaction and Validation

- Search should not submit malformed requests; debounce only if implementation time permits.
- Filters should be composable and visibly removable.
- Quantity selector must prevent values below 1 and above the UI-known limit, but the server must revalidate.
- Booking button shows a pending state while the request is in flight.
- Prevent accidental duplicate clicks while a mutation is pending.
- Cancellation requires explicit confirmation.
- Admin forms show field-level errors and preserve valid entered values after a server validation error.
- Display server error messages using safe, user-readable text.

## 7. UI States

| State | Expected behavior |
|---|---|
| Initial loading | Skeleton or progress indicator; avoid layout jumping |
| Empty event list | Explain no events match and offer Clear filters |
| Empty bookings | Explain that no bookings exist and link to Events |
| Form validation | Show field-level message and focus the first invalid field |
| API failure | Show concise message and retry where safe |
| Booking conflict | Explain that availability changed; refresh event availability |
| Booking success | Show confirmation with booking reference and total |
| Cancellation success | Update status and availability |
| Unauthorized | Redirect to login or show access-denied page |
| Forbidden admin route | Show a clear permission message |
| Not found | Provide a route back to Events |

## 8. Visual Design Tokens

Use a restrained neutral interface. These are implementation defaults, not assessment-mandated branding.

### Color
- Page background: `#F8FAFC`
- Surface/card: `#FFFFFF`
- Primary text: `#0F172A`
- Secondary text: `#475569`
- Primary action: `#2563EB`
- Border: `#E2E8F0`
- Success: `#15803D`
- Warning: `#B45309`
- Error: `#B91C1C`

Maintain WCAG AA contrast for text and interactive controls. Do not rely on color alone to convey status.

### Typography
- Use a readable sans-serif system stack or Inter.
- Page heading: 28–32 px desktop, 24–28 px mobile.
- Section heading: 20–24 px.
- Body: 16 px.
- Supporting text: 14 px, with sufficient contrast.
- Use consistent weights and avoid excessive font styles.

### Spacing and Layout
- Base spacing scale: 4, 8, 12, 16, 24, 32, 48 px.
- Content max width: approximately 1200 px.
- Card padding: 16–24 px.
- Use consistent alignment and clear grouping.
- Use a single-column layout on narrow screens; event grids may expand to two or three columns at larger breakpoints.

## 9. Responsive Behavior

- Mobile: compact navigation, stacked filters, full-width primary actions, single-column event cards.
- Tablet: filters may wrap; two-column event grid where space allows.
- Desktop: horizontal filter layout where practical; wider content container and multi-column event grid.
- Admin tables must remain usable on small screens through horizontal scrolling or a card/list alternative.

## 10. Accessibility

- Use semantic landmarks, headings, buttons, forms, and labels.
- Every input has a programmatic label.
- All actions are keyboard accessible with visible focus indicators.
- Dialogs manage focus and support Escape where appropriate.
- Provide accessible names for icon-only controls.
- Announce important success/error updates to assistive technology.
- Use sufficient contrast and do not encode status only by color.
- Respect reduced-motion preferences; avoid unnecessary animation.

## 11. Content and Microcopy

Prefer direct labels:
- “Available tickets”
- “Tickets”
- “Book tickets”
- “My bookings”
- “Cancel booking”
- “This event has already started.”
- “Not enough tickets are available. Please refresh and try again.”
- “You can cancel this booking only before the event starts.”

Avoid misleading labels such as “Payment complete” because payment is outside the MVP unless explicitly required.

## 12. UX Acceptance Checklist

- A first-time visitor can find an event without registering.
- A customer can understand the event price and ticket quantity before booking.
- Booking confirmation appears only after backend success.
- A user can identify which bookings are cancellable and why.
- Validation errors are visible, specific, and associated with fields.
- Loading, empty, error, and success states exist for core screens.
- Main flows work by keyboard and on mobile widths.
