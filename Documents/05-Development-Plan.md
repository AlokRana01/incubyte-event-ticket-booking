# Development Plan
## Incubyte Event Ticket Booking System

**Timebox:** 2 days  
**Method:** Antigravity-assisted implementation with human review  
**Priority:** Balanced, with correctness of booking rules and assessment evidence protected

## 1. Delivery Strategy

Build the smallest complete vertical slice first: database and API foundations, then authentication, event discovery/admin, booking/cancellation, frontend integration, and verification. Use tests before or alongside business logic. Do not spend the deadline on optional features, advanced animations, or deployment polish while core acceptance criteria remain incomplete.

## 2. Priority Levels

- **P0:** Required for a functioning, assessable MVP.
- **P1:** Important quality and evidence work; complete after P0.
- **P2:** Optional polish only if all P0/P1 work is stable.

## 3. Two-Day Roadmap

### Day 1: Backend, Database, and Core Rules

| Phase | Priority | Work | Exit criteria |
|---|---|---|---|
| 0. Repository and plan | P0 | Inspect starter repository and assessment; confirm exact requirements; create project structure, `AGENTS.md`/agent instructions, README skeleton, task checklist. | Scope and commands documented; clean Git baseline. |
| 1. Environment setup | P0 | Set up FastAPI, PostgreSQL connection, SQLAlchemy, Alembic, Pydantic settings, CORS, health endpoint, pytest. | App starts; database connects; initial migration runs; health test passes. |
| 2. Data model | P0 | Implement User, Event, Booking models, constraints, indexes, relationships, and migrations. | Migrations apply cleanly; model tests pass. |
| 3. Authentication | P0 | Registration, password hashing, login, JWT issue/validation, current-user dependency, admin role dependency. | Auth API tests pass for valid/invalid credentials and role access. |
| 4. Event APIs | P0 | Upcoming event list/detail, name search, venue/category/date/price filters, admin create/update/delete and capacity validation. | Event API and admin authorization tests pass. |
| 5. Booking domain | P0 | Booking service, server-side total calculation, price snapshots, atomic inventory reservation, ownership-scoped history, cancellation transaction. | Booking/cancellation unit and integration tests pass, including concurrency or transaction-focused inventory tests. |
| 6. Day 1 review | P0 | Run full backend suite, inspect API schema, fix critical failures, commit stable work. | Backend core is demonstrable and test suite is green. |

### Day 2: Frontend, Integration, Quality, and Submission

| Phase | Priority | Work | Exit criteria |
|---|---|---|---|
| 7. Frontend foundation | P0 | Vite React TypeScript app, Tailwind, router, API client, shared layout, typed API models. | Frontend starts and routes render. |
| 8. Public event flow | P0 | Event list, search/filter, event details, availability, quantity selector. | Visitor can discover and inspect upcoming events. |
| 9. Auth flow | P0 | Registration/login forms, token handling, protected routes, logout behavior. | Customer can authenticate and reach protected screens. |
| 10. Booking flow | P0 | Booking submission, pending/success/error states, My Bookings, cancellation confirmation and status refresh. | Customer can book, view, and cancel eligible bookings end-to-end. |
| 11. Admin flow | P0 | Admin event list and create/edit/delete forms with capacity fields. | Admin can manage events; customer is blocked from admin actions. |
| 12. Integration and edge cases | P0 | Verify API/UI contracts, invalid inputs, past event, insufficient seats, ownership, duplicate cancellation, capacity reduction, price snapshot. | Critical end-to-end scenarios pass. |
| 13. Quality and accessibility | P1 | Responsive layout, keyboard focus, clear errors/empty/loading states, lint/type checks, remove dead code. | No critical UI defects; checks pass. |
| 14. Submission evidence | P0 | README setup guide, architecture summary, API docs, test report, screenshots if useful, Git history review, AI tool usage/history disclosure. | A reviewer can run, test, and understand the project. |
| 15. Final regression | P0 | Fresh environment run, migrations, seed/admin setup, full tests, manual happy-path demo. | Reproducible successful demonstration. |

## 4. Dependency Order

```text
Project setup
   |
Database models + migrations
   |
Authentication and roles
   |
Event APIs
   |
Booking/cancellation services + tests
   |
Frontend foundation
   |
Event and auth screens
   |
Booking and admin screens
   |
End-to-end regression
   |
README + test report + AI-use history
```

Do not start frontend booking integration against unstable endpoint contracts. Define request/response schemas early and use FastAPI OpenAPI as the contract.

## 5. Required Test Matrix

### Authentication
- Registration success and duplicate email.
- Invalid input and weak/invalid password policy.
- Login success and incorrect password.
- Missing, malformed, and expired JWT.
- Customer blocked from admin endpoint.

### Event
- Upcoming events returned; past events excluded from bookable results.
- Search by name.
- Each filter independently and in combination.
- Event detail not found.
- Admin create/update success.
- Customer event mutation forbidden.
- Capacity cannot be reduced below active reservations.

### Booking
- Valid booking success.
- Zero, negative, fractional, malformed, and over-limit quantity rejected.
- Insufficient seats rejected.
- Past event booking rejected.
- Total calculated on server.
- Unit price and total snapshots persist after event price update.
- Concurrent requests cannot reserve more than capacity.
- Customer sees only own bookings.

### Cancellation
- Owner can cancel before event start.
- Non-owner cannot cancel.
- Cancellation at/after event start rejected.
- Already-cancelled booking cannot be cancelled again.
- Repeated/concurrent cancellation restores seats once only.

### Frontend
- Event loading, empty, and API error states.
- Login/register validation.
- Protected route behavior.
- Booking pending and success states.
- Booking conflict message.
- Cancellation confirmation and updated status.
- Admin route protection and form validation.

## 6. Definition of Done

A feature is done only when:
- Its acceptance criteria are implemented.
- Backend validation and authorization are enforced server-side.
- Relevant automated tests pass.
- Error and boundary cases are handled.
- API and frontend contracts agree.
- No secrets or local database files are committed.
- Code is readable, typed where applicable, and free of avoidable duplication.
- The change is committed with a meaningful Git message.

The project is submission-ready only when:
- Fresh setup instructions work.
- Database migrations apply.
- A documented admin setup path exists.
- Backend and frontend start using documented commands.
- Critical automated tests pass.
- Main customer and admin journeys can be demonstrated.
- README includes features, stack, setup, environment variables, test commands, API docs, and known limitations.
- Test report summarizes coverage and results.
- AI assistance is transparently documented, with human verification of generated code.

## 7. Antigravity Execution Protocol

For each phase, give the coding agent one bounded task:
1. Read the PRD, SRS, architecture, UI/UX, and this plan before editing.
2. Inspect the existing repository and report current state.
3. Implement only the requested phase; do not silently expand scope.
4. Write or update tests with the implementation.
5. Run relevant tests, lint, and type checks.
6. Report changed files, commands run, results, unresolved risks, and next dependency.
7. Do not claim tests pass unless the command was actually executed and its output checked.
8. Stop and ask before changing agreed technology or business rules.

Suggested phase completion commit labels:
- `chore: initialize project structure`
- `feat: add database models and migrations`
- `feat: implement authentication and roles`
- `feat: add event catalogue and admin APIs`
- `feat: implement transactional booking and cancellation`
- `feat: build event discovery and authentication UI`
- `feat: integrate customer booking workflows`
- `feat: add admin event management UI`
- `test: cover critical booking and authorization rules`
- `docs: finalize assessment submission documentation`

## 8. Scope Control

If time becomes constrained, preserve in this order:
1. Booking correctness and seat-inventory integrity.
2. Authentication, authorization, and ownership.
3. Event discovery and admin event management.
4. Booking history and cancellation.
5. Automated tests and reproducible setup.
6. Clear UI states and responsive behavior.
7. Visual polish.

Defer optional animations, complex filtering widgets, email notifications, payment integration, QR tickets, public cloud deployment, and nonessential dashboards.
