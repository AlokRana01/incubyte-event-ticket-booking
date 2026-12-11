
# Incubyte Assessment Development Rules

## Project Objective
Build a complete Event Ticket Booking System
according to the supplied Incubyte assessment.

## Technology Stack
- Frontend: React + TypeScript + Tailwind CSS
- Backend: Python + FastAPI
- Database: PostgreSQL
- ORM: SQLAlchemy
- Migrations: Alembic
- Backend tests: Pytest
- Frontend tests: Vitest and React Testing Library

## Mandatory Engineering Rules

1. Follow Test-Driven Development.
2. Write failing tests before implementation.
3. Follow Red-Green-Refactor.
4. Never skip tests to make a feature appear complete.
5. Do not use in-memory storage as the application database.
6. Use proper database transactions for bookings.
7. Prevent concurrent seat overselling.
8. Enforce authorization on the backend.
9. Hash passwords securely.
10. Keep business logic out of route handlers.
11. Follow SOLID principles.
12. Use meaningful names and modular code.
13. Never hardcode secrets.
14. Do not fabricate test results.
15. Do not silently remove existing tests.
16. Do not rewrite Git history.
17. Do not commit without user approval.

## AI Usage Transparency

- Explain which files you change.
- Explain why each change is needed.
- Document AI-assisted work accurately.
- Preserve complete AI conversation history.
- Include appropriate AI co-author trailers
  in AI-assisted commits.

## Workflow for Every Feature

1. Inspect existing code.
2. Explain the requirement.
3. Identify affected files.
4. Prepare an implementation plan.
5. Write tests first.
6. Run tests and demonstrate failure.
7. Implement minimum required code.
8. Run tests and demonstrate success.
9. Refactor.
10. Run regression tests.
11. Present a summary and changed files.
12. Wait for approval before committing.

## Restrictions

- No unnecessary features.
- No fake API responses.
- No mock database in production.
- No premature microservices.
- No skipping TDD.
- No claiming functionality works without
  actually running the relevant tests.
