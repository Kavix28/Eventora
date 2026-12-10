# Eventora — Testing & QA Plan

## 1. Automated Backend Tests (JUnit 5 + MockMvc / Testcontainers or Postgres)
- Organization registration, login, invalid credentials, JWT validation
- Cross-organization isolation / IDOR rejection (Org B cannot access/modify Org A events or participants)
- Event creation, validation (`endTime > startTime`), publishing readiness checks
- Unpublished (`DRAFT`) event hidden on `/api/v1/public/events/{slug}` (`404`), accessible via authenticated owner preview
- Dynamic form validation (required, email, phone, number, date, dropdown/radio/checkbox option validation, rejection of invalid inputs)
- Ticket capacity & window checks (not open yet, expired, manually closed, category sold out, overall event cap reached, unsafe capacity reduction blocked)
- Concurrent registration attempts (`ExecutorService` multi-thread test verifying zero overbooking!)
- Duplicate email registration rejected (`409 Conflict`)
- CSV export escaping & formula-injection neutralization (`=`, `+`, `-`, `@` prefixed with `'`)

## 2. Automated Frontend Tests (Vitest + React Testing Library)
- Auth login/signup form validation
- Dynamic registration form rendering & validation
- Landing page builder add/remove/reorder interactions

## 3. End-to-End Browser Verification
Full walkthrough against running Postgres + Mailpit + Spring Boot + Vite/Nginx:
1. Org sign-up -> 2. Dashboard -> 3. Create event -> 4. Build & reorder landing page + theme -> 5. Build dynamic form -> 6. Set ticket categories -> 7. Publish -> 8. Open `/event/{slug}` unauthenticated -> 9. Register attendee -> 10. Verify confirmation & Mailpit email -> 11. View participant in dashboard, filter, export CSV.
