# Eventora — Implementation Plan

1. **Initialize Stack & Infrastructure:** Maven Wrapper + Spring Boot 3.4.x (Java 21), React + TypeScript + Vite + Tailwind + shadcn/ui-style primitives, Docker Compose (PostgreSQL 16 + Mailpit), `.env.example`, Flyway `V1__init_schema.sql`.
2. **Auth, Org Isolation, Media & Org Dashboard:** BCrypt, JJWT, `SecurityFilterChain`, org registration/login/settings, validated local media upload, dashboard metrics.
3. **Event Wizard, Landing Page Builder & Form Builder:** 5-step wizard with draft persistence, 3-panel no-code landing page builder + shared `<EventLandingRenderer />`, dynamic form builder with 9 types + presets + preview.
4. **Ticket Categories, Publishing, Public Event & Registration + Email:** Pessimistic locking capacity checks, slug generation, publish/unpublish/close/reopen, public `/event/:slug`, dynamic validation, confirmation page, SMTP Mailpit email.
5. **Event Dashboard & CSV Export:** Per-event analytics, participant search/filter/detail modal, formula-safe CSV export, event edits/cancellation/deletion.
6. **Testing, Bonus Polish & Deliverables:** JUnit 5 + Mockito integration tests (including concurrency & IDOR), frontend Vitest tests, browser E2E verification, QR ticket/chart/2nd template bonus where clean, README + screenshots + `docs/DEMO_SCRIPT.md`, clean Git history.
