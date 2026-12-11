# Product Requirements Document (PRD)
## Incubyte Event Ticket Booking System

**Project slug:** `incubyte-event-ticket-booking`  
**Document status:** MVP baseline  
**Delivery constraint:** 2 days  
**Priority:** Balanced

## 1. Product Summary

A web application that enables visitors to discover upcoming events and registered users to reserve tickets. Administrators manage event information and seat inventory. The system must enforce booking rules consistently on the server and preserve reliable booking records.

## 2. Problem Statement

Manual or fragmented event booking can make it difficult for users to find relevant events, understand availability, reserve the correct number of seats, and manage cancellations. Event administrators also need a controlled way to publish events and maintain seat capacity.

The MVP provides one coherent flow for event discovery, authentication, booking, cancellation, and event administration.

## 3. Target Users

- **Visitor:** explores upcoming events and searches/filter events.
- **Registered customer:** books tickets and views or cancels eligible bookings.
- **Administrator:** creates, updates, and manages events and seat inventory.

## 4. Goals

1. Make upcoming events easy to discover.
2. Allow authenticated users to create valid bookings.
3. Prevent bookings beyond available capacity and prevent overselling under concurrent requests.
4. Enforce booking ownership and cancellation rules.
5. Give administrators controlled event and seat management.
6. Demonstrate clean implementation, test-driven development, API/database correctness, and a clear Git history.

## 5. MVP Features

### 5.1 Authentication
- User registration.
- Login and logout.
- Passwords stored as secure hashes.
- JWT-based authenticated API access.
- Role-aware authorization for administrative actions.

### 5.2 Event Discovery
- List upcoming events.
- Event detail view.
- Search by event name.
- Filter by venue, category, date, and price.
- Do not offer past events as bookable events.

### 5.3 Administration
- Admin-only create, read, update, and delete event operations.
- Configure event date/time, venue, category, ticket price, and total seat capacity.
- Add or adjust seats subject to inventory integrity rules.
- Prevent unsafe capacity reductions below already committed bookings.

### 5.4 Booking
- Authenticated users select an event and ticket quantity.
- Validate quantity and current availability on the backend.
- Enforce seat limits and prevent overbooking.
- Store the price per ticket and total price as a booking-time snapshot.
- Display booking confirmation and booking history.

### 5.5 Cancellation
- Users can cancel only their own eligible bookings.
- Cancellation is allowed only before the event starts.
- A booking cannot be cancelled more than once.
- Cancelled seats return to available inventory exactly once.

## 6. MVP Scope

**In scope:** registration, login, event catalogue, search/filter, event details, admin event CRUD, seat capacity, booking, booking history, eligible cancellation, authorization, validation, API documentation, automated tests, README, test report, and AI-use history.

**Out of scope:** payment gateway, seat-map selection, ticket QR codes, email/SMS notifications, social login, refunds, waitlists, coupons, recommendations, analytics dashboards, multi-tenant organizations, mobile apps, and advanced animations.

## 7. User Stories

- As a visitor, I can browse upcoming events so I can discover what is available.
- As a visitor, I can search by event name and filter by venue, category, date, and price.
- As a user, I can register and log in to access booking features.
- As a customer, I can book a valid number of tickets when seats are available.
- As a customer, I can see my bookings and their current statuses.
- As a customer, I can cancel my own booking before the event begins.
- As an administrator, I can create and update events.
- As an administrator, I can manage seat capacity without invalidating existing bookings.
- As an administrator, I cannot be bypassed by a non-admin user calling an admin API directly.

## 8. Business Rules

1. Only upcoming events can be booked.
2. Booking requires authentication.
3. Ticket quantity must be a positive integer and must not exceed the configured per-booking limit.
4. A booking must not exceed currently available seats.
5. Availability changes must be atomic to prevent overselling.
6. A customer may cancel only a booking they own.
7. Cancellation is rejected at or after the event start time.
8. A cancelled booking cannot be cancelled again.
9. Cancellation restores inventory once only.
10. Booking stores the ticket price and total at the time of booking.
11. Administrative endpoints require an administrator role.
12. Event capacity cannot be reduced below the number of seats already committed to active bookings.

## 9. Success Metrics

- All critical booking and cancellation rules have automated tests.
- No successful booking causes sold/committed seats to exceed event capacity.
- Unauthorized users cannot access protected or admin operations.
- Booking totals remain stable if an event's price changes later.
- All MVP user journeys work from UI through API to database.
- A reproducible test command and setup instructions are documented.

## 10. Assumptions

- One ticket type and one price per event are sufficient for the MVP.
- Payment processing is not required unless the assessment explicitly states otherwise.
- Admin accounts can be provisioned through a controlled seed/command rather than public self-registration.
- Event times are stored consistently (UTC recommended) and displayed in the user's configured/local context.
- The assessment's stated seat limits and cancellation policy take precedence over defaults in this document.

## 11. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Concurrent bookings oversell seats | Use database transactions and row-level locking or an atomic conditional update. |
| Users manipulate another booking | Derive user identity from JWT and enforce ownership in backend queries. |
| Admin controls exposed in UI only | Enforce role checks on every admin API. |
| Price changes alter historical booking totals | Store booking-time unit price and total snapshots. |
| Time-zone or boundary errors | Store aware timestamps consistently; test immediately before and at event start. |
| Two-day schedule slips | Build critical workflows first; defer non-MVP polish. |

## 12. Acceptance Criteria

- A visitor can view upcoming events and search/filter them.
- A user can register, log in, and access authenticated endpoints.
- An authenticated user can book tickets only when quantity and inventory rules pass.
- Simultaneous bookings cannot exceed capacity.
- Booking history shows only the authenticated user's bookings.
- A user can cancel their own booking before event start; cancellation is rejected after start, for another user's booking, or when already cancelled.
- Inventory is restored exactly once after successful cancellation.
- Admins can manage events and capacity; non-admins receive a forbidden response.
- Automated tests cover positive, negative, boundary, and authorization cases.
- README, test evidence, and AI-use disclosure/history are included in the submission.
