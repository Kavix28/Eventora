# Eventora — Event Management & Registration Platform

> **Create. Publish. Connect.**  
> Multi-tenant SaaS event management platform enabling organizations to create events, compose custom no-code landing pages, configure dynamic participant registration forms, enforce concurrency-safe free ticket capacities, and manage attendees from a real-time dashboard.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Completed Features & Assignment Coverage](#2-completed-features--assignment-coverage)
3. [Skipped Features & Known Limitations](#3-skipped-features--known-limitations)
4. [Assumptions & Design Decisions](#4-assumptions--design-decisions)
5. [Application Screenshots](#5-application-screenshots)
6. [Technology Stack & Rationale](#6-technology-stack--rationale)
7. [System Architecture](#7-system-architecture)
8. [Database Schema (ER Diagram)](#8-database-schema-er-diagram)
9. [Repository Structure](#9-repository-structure)
10. [Quick Start (Docker Compose)](#10-quick-start-docker-compose)
11. [Local Development Setup](#11-local-development-setup)
12. [Environment Variables](#12-environment-variables)
13. [Test Credentials](#13-test-credentials)
14. [API Documentation](#14-api-documentation)
15. [Testing & Verification](#15-testing--verification)
16. [Security Considerations](#16-security-considerations)
17. [Production Deployment](#17-production-deployment)

---

## 1. Project Overview

Eventora is an end-to-end event management and registration platform built as a modular monolith with React, TypeScript, Spring Boot (Java 21), PostgreSQL, Flyway, and SMTP email delivery. Organizations sign up for isolated workspaces, create draft events through a 5-step wizard, design custom event landing pages without writing code, define dynamic registration forms, enforce free ticket tier capacities, publish clean `/event/{slug}` URLs, and manage registrations with live analytics and CSV export.

---

## 2. Completed Features & Assignment Coverage

### Core Modules (Modules 1–9 & 11)
- **Module 1 — Organization Authentication & Isolation:** Organization sign-up (name, email, phone, password, logo upload, description), login, logout, BCrypt hashing, JWT authentication, and strict server-side tenant ownership verification on every protected route.
- **Module 2 — Organization Dashboard:** Real database-backed KPIs (`totalEvents`, `activeEvents`, `totalRegistrations`), upcoming and past event lists, recent registrations feed, and quick event creation CTA.
- **Module 3 — Event Creation Wizard:** 5-step persistent draft wizard capturing event basics, date/time validation, online/offline mode, venue, organizer details, contact info, banner, and logo uploads.
- **Module 4 — No-Code Landing Page Builder (Highest Priority):** 3-panel editor (left section list & ordering, center live preview, right content & theme inspector) supporting all 7 structured section types (`ABOUT`, `SCHEDULE`, `SPEAKERS`, `SPONSORS`, `VENUE`, `FAQS`, `CONTACT`), add/remove/up-down reordering, custom primary/background/text colors, typography, button styles, custom hero/section images, pre-publish owner preview, and one shared `<EventLandingRenderer />` component for preview and public pages.
- **Module 5 — Dynamic Registration Form Builder:** Visual form builder supporting all 9 core field types (`SHORT_TEXT`, `LONG_TEXT`, `EMAIL`, `PHONE`, `NUMBER`, `DROPDOWN`, `RADIO`, `CHECKBOX`, `DATE`), 11 quick presets, custom options, mandatory/optional toggles, live form preview, immutable `fieldKey` identifiers, and historical `fieldLabelSnapshot` preservation with client + server validation.
- **Module 6 — Ticket Categories & Capacity:** Multiple free ticket tiers per event (`General`, `Student Pass`, `VIP`, etc.), per-category quantity, overall event registration limit, opening/closing registration windows, live remaining seat counts, automatic closure on sold-out/deadline, and PostgreSQL pessimistic row locking (`SELECT ... FOR UPDATE`) to prevent overbooking.
- **Module 7 — Publishing & Public Links:** Unique readable slugs (`/event/{slug}`), publish/unpublish, close/reopen registrations, copy public link, authenticated owner draft preview, and strict hiding (`404`) of unpublished/cancelled events from public endpoints.
- **Module 8 — Participant Registration & Email:** Unauthenticated registration flow, dynamic validation, unique `EVT-XXXXXXXX` registration ID, unguessable confirmation page token, post-commit async SMTP confirmation email (integrated with Mailpit in Docker Compose) that never rolls back a saved seat on mail failure.
- **Module 9 — Event Management Dashboard:** Per-event registration totals, category capacity breakdown, remaining seats, searchable & filterable participant table (name/email/phone/ID, ticket tier, date range), full participant answer detail modal, safe capacity-reduction blocking, confirmation dialogs for cancel/delete, and formula-injection-safe CSV export.
- **Module 11 — UI/UX:** Responsive mobile/tablet/desktop layouts, skeleton loading states, empty states, clear inline/API error messages, and toast notifications.

### Implemented Bonus Features
- **Multiple Landing Page Templates:** *Modern Split* and *Classic Editorial* layouts selectable in the landing page builder.
- **Drag-and-Drop Section Ordering:** HTML5 drag-and-drop alongside up/down controls in the landing page builder.
- **Custom Validation Rules:** Configurable `minLength`/`maxLength` for text fields and `minValue`/`maxValue` for numeric fields enforced on client and server.
- **Bonus Media Fields:** Optional promotional video embed URL and multi-image event gallery.
- **Downloadable QR Pass:** QR code ticket generated on the confirmation page with one-click PNG download and print support.
- **Registrations-Over-Time Chart:** Daily registration trend chart powered by Recharts and real SQL aggregation.
- **Automated Test Suites:** Spring Boot + PostgreSQL integration/concurrency/IDOR/CSV tests and frontend Vitest component tests.

---

## 3. Skipped Features & Known Limitations

- **Skipped Bonus Features:**
  - *Module 10 — Platform Admin Panel:* Deferred to prioritize 100% completion, security, and verification of Core Modules 1–9.
  - *Bonus File-Upload Form Field:* Participant form builder supports the 9 core field types; dynamic participant file attachments were intentionally omitted to keep registration storage lean and focused.
- **Known Limitations:**
  - **Local Disk Media Storage:** Uploaded organization logos, event banners, and speaker/sponsor images are stored on the backend's local filesystem (`UPLOAD_DIR`, persisted in Docker volume `eventora_uploads`). On ephemeral cloud platforms without persistent volumes, media uploads would reset on redeploy unless pointed to object storage (S3/Cloudinary).
  - **Stateless JWT Logout:** Logout clears the client session; issued JWTs remain valid until `JWT_EXPIRATION_MS` expires unless a server-side revocation list is added later.
  - **In-Memory Rate Limiting Not Added:** Public registration relies on duplicate-email uniqueness and pessimistic DB locks; high-volume DDoS rate limiting should sit at the reverse proxy/CDN layer in production.

---

## 4. Assumptions & Design Decisions

1. **Single Organization Account Model:** Organization sign-up creates a single authenticated organization record (`organizations`) acting as both tenant identity and login principal, avoiding redundant multi-user RBAC complexity not required by the assignment.
2. **Form Versioning via Stable Keys & Answer Snapshots:** Each field generates an immutable `field_key` on creation. Submitted answers store `field_label_snapshot` and `field_type` alongside `field_key` in `registration_answers`, preserving historical submissions when organizers rename or remove fields.
3. **Indexed Participant Search Extraction:** On submission, the backend extracts normalized `attendee_name`, `attendee_email`, and `attendee_phone` from matching standard keys/types (`EMAIL`, `PHONE`, `full_name`/first text field) onto `registrations` for fast search/filtering, confirmation email delivery, and duplicate-email-per-event prevention.
4. **Effective Seat Calculation:** Remaining seats for a ticket category are `min(category.quantity - category.registered_count, max(0, event.max_registrations - event.registered_count))` when an overall event limit is set.
5. **Non-Blocking Confirmation Email:** SMTP email sending runs asynchronously after transaction commit (`TransactionSynchronization.afterCommit`) so SMTP delays or transient failures update `email_status` (`SENT` / `FAILED` / `SKIPPED`) without rolling back a confirmed registration.

---

## 5. Application Screenshots

| Product Home | Organization Dashboard |
| --- | --- |
| ![Product Home](docs/screenshots/01-product-home.png) | ![Organization Dashboard](docs/screenshots/09-organization-dashboard.png) |

| No-Code Landing Page Builder | Dynamic Form Builder |
| --- | --- |
| ![Landing Page Builder](docs/screenshots/02-landing-page-builder.png) | ![Form Builder](docs/screenshots/03-form-builder.png) |

| Public Event Page (Desktop) | Public Event Page (Mobile) |
| --- | --- |
| ![Public Event Desktop](docs/screenshots/05-public-event-desktop.png) | ![Public Event Mobile](docs/screenshots/06-public-event-mobile.png) |

| Confirmation & QR Pass | Mailpit SMTP Confirmation |
| --- | --- |
| ![Registration Confirmation](docs/screenshots/07-registration-confirmation.png) | ![Mailpit Email](docs/screenshots/08-mailpit-email.png) |

| Event Management & CSV Export | Review & Publish Step |
| --- | --- |
| ![Event Management Dashboard](docs/screenshots/10-event-management-dashboard.png) | ![Review and Publish](docs/screenshots/04-review-publish.png) |

---

## 6. Technology Stack & Rationale

- **React 19 + TypeScript + Vite:** Strong type safety across complex builder JSON configs and fast production bundling.
- **Tailwind CSS + Lucide Icons + Sonner:** Rapid, consistent SaaS UI styling without heavy runtime UI overhead.
- **TanStack Query + React Hook Form + Zod + Axios:** Declarative server-state caching/invalidation and schema-driven client validation matching backend rules.
- **Recharts + `qrcode.react`:** Lightweight analytics visualization and client-side downloadable QR ticket generation.
- **Java 21 + Spring Boot 3.5 + Spring Security (JWT) + Spring Data JPA:** Mature enterprise backend with declarative transactions, Bean Validation, and strict security filter enforcement.
- **PostgreSQL 16 + Flyway:** ACID transactions, row-level `FOR UPDATE` locking for seat capacity, JSONB for flexible landing configs/answer snapshots, and versioned SQL migrations.
- **Spring Mail + Mailpit:** Standards-based SMTP delivery with zero-configuration local email inspection.

---

## 7. System Architecture

```mermaid
flowchart LR
    Visitor["Public Visitor / Attendee"] -->|"HTTP / SPA"| Nginx["Frontend (React + Vite / Nginx :5173)"]
    Organizer["Organizer Browser"] -->|"HTTP / SPA + JWT"| Nginx
    Nginx -->|"/api/v1/*"| API["Spring Boot Modular Monolith (:8080)"]
    API --> Security["JwtAuthenticationFilter + Org Ownership Checks"]
    Security --> Modules["auth | organization | event | registration | dashboard"]
    Modules --> JPA["Spring Data JPA / Hibernate (UTC, Pessimistic Locks)"]
    JPA --> PG[("PostgreSQL 16 (Flyway Managed)")]
    Modules -->|"Post-Commit @Async"| SMTP["SMTP / Mailpit (:1025 / UI :8025)"]
    Modules --> Storage["Validated Local Media Storage (/api/v1/media)"]
```

---

## 8. Database Schema (ER Diagram)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ EVENTS : owns
    EVENTS ||--|| EVENT_LANDING_PAGES : configures
    EVENTS ||--o{ REGISTRATION_FORM_FIELDS : defines
    EVENTS ||--o{ TICKET_CATEGORIES : offers
    EVENTS ||--o{ REGISTRATIONS : receives
    TICKET_CATEGORIES ||--o{ REGISTRATIONS : classifies
    REGISTRATIONS ||--o{ REGISTRATION_ANSWERS : stores

    ORGANIZATIONS {
        uuid id PK
        varchar name
        varchar slug UK
        varchar email UK
        varchar phone
        varchar password_hash
        varchar logo_url
        text description
        boolean active
    }

    EVENTS {
        uuid id PK
        uuid organization_id FK
        varchar name
        varchar slug UK
        varchar category
        date event_date
        time start_time
        time end_time
        varchar mode
        varchar venue
        varchar status
        boolean registration_closed
        timestamptz registration_start_at
        timestamptz registration_end_at
        int max_registrations
        int registered_count
    }

    EVENT_LANDING_PAGES {
        uuid event_id PK,FK
        varchar template
        jsonb config
    }

    REGISTRATION_FORM_FIELDS {
        uuid id PK
        uuid event_id FK
        varchar field_key
        varchar label
        varchar field_type
        boolean required
        jsonb options
        jsonb validation_rules
        int sort_order
    }

    TICKET_CATEGORIES {
        uuid id PK
        uuid event_id FK
        varchar name
        int quantity
        int registered_count
        int sort_order
    }

    REGISTRATIONS {
        uuid id PK
        varchar registration_code UK
        uuid confirmation_token UK
        uuid event_id FK
        uuid ticket_category_id FK
        varchar attendee_name
        varchar attendee_email
        varchar attendee_phone
        varchar email_status
        timestamptz registered_at
    }

    REGISTRATION_ANSWERS {
        uuid id PK
        uuid registration_id FK
        varchar field_key
        varchar field_label_snapshot
        varchar field_type
        jsonb answer_value
    }
```

---

## 9. Repository Structure

```text
Eventora/
├── backend/
│   ├── src/main/java/com/eventora/
│   │   ├── auth/            # Organization signup, login, logout
│   │   ├── organization/    # Organization entity & profile settings
│   │   ├── event/           # Events, landing pages, form fields, ticket categories
│   │   ├── registration/    # Public event view, concurrency-safe registration, CSV export, email
│   │   ├── dashboard/       # Organization dashboard metrics & recent registrations
│   │   ├── security/        # JWT service, filter chain, CORS, BCrypt
│   │   ├── config/          # OpenAPI config & idempotent demo data seeder
│   │   ├── exception/       # Global REST error handler
│   │   └── common/          # SlugUtils, MediaController, ApiErrorResponse
│   ├── src/main/resources/
│   │   ├── db/migration/V1__init_schema.sql
│   │   └── application.yml
│   ├── src/test/java/com/eventora/
│   ├── Dockerfile
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── components/      # Shared EventLandingRenderer, DynamicRegistrationForm, UI primitives
│   │   ├── features/builder/# LandingPageBuilder, FormBuilder, TicketCategoriesEditor
│   │   ├── hooks/           # Auth context & token management
│   │   ├── layouts/         # Responsive DashboardLayout
│   │   ├── pages/           # Public pages + Organizer dashboard/wizard/management pages
│   │   ├── routes/          # Public & protected route guards
│   │   ├── services/        # Centralized Axios API client
│   │   ├── types/           # TypeScript API contracts
│   │   └── utils/           # Formatting & Tailwind utilities
│   ├── tests/               # Vitest unit/component tests
│   ├── Dockerfile
│   └── nginx.conf
├── docs/                    # Architecture, requirements, DB schema, API spec, demo script, screenshots
├── .github/workflows/ci.yml
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 10. Quick Start (Docker Compose)

Run the entire stack (PostgreSQL 16, Mailpit SMTP sandbox, Spring Boot API, and Nginx frontend) with one command:

```bash
cp .env.example .env
docker compose up --build
```

Services will be available at:
- **Frontend Web App:** `http://localhost:5173`
- **Sample Public Event Page:** `http://localhost:5173/event/techfest-2026`
- **Backend REST API & Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **Mailpit Email Inbox UI:** `http://localhost:8025`

---

## 11. Local Development Setup

**Prerequisites:** Java 21, Node.js 20+, Docker (for PostgreSQL & Mailpit).

1. **Start PostgreSQL and Mailpit:**
   ```bash
   docker compose up -d postgres mailpit
   ```
2. **Run Backend (uses Maven Wrapper — no global Maven needed):**
   ```bash
   cd backend
   ./mvnw spring-boot:run
   # On Windows PowerShell: .\mvnw.cmd spring-boot:run
   ```
3. **Run Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`. Vite proxies `/api/*` requests directly to `http://localhost:8080`.

---

## 12. Environment Variables

See [`.env.example`](.env.example) for the complete template. Never commit `.env`.

| Variable | Description | Default |
| --- | --- | --- |
| `DB_URL` | PostgreSQL JDBC URL | `jdbc:postgresql://localhost:5432/eventora` |
| `DB_USERNAME` / `DB_PASSWORD` | PostgreSQL credentials | `eventora` / `eventora_dev_password` |
| `JWT_SECRET` | HMAC-SHA256 signing secret (override in prod) | Dev fallback in `application.yml` |
| `JWT_EXPIRATION_MS` | JWT validity duration in ms | `86400000` (24h) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173,http://localhost:3000` |
| `UPLOAD_DIR` | Local filesystem directory for uploaded media | `./uploads` |
| `FRONTEND_URL` | Frontend origin used in confirmation emails | `http://localhost:5173` |
| `MAIL_ENABLED` | Enable/disable SMTP confirmation emails | `true` |
| `SMTP_HOST` / `SMTP_PORT` | SMTP host & port (`mailpit` / `1025` in Docker) | `localhost` / `1025` |
| `VITE_API_BASE_URL` | Frontend API base path/URL | `http://localhost:8080/api/v1` |

---

## 13. Test Credentials

When the database starts empty, `DemoDataSeeder` creates one sample organization and a published sample event (`/event/techfest-2026`):

- **Organization Email:** `demo@eventora.dev`
- **Password:** `DemoPass123!`
- **Organization Name:** `Acme Tech Collective`

*(You can also register any new organization directly via `/register`.)*

---

## 14. API Documentation

Interactive OpenAPI 3 documentation is served automatically by Springdoc OpenAPI:
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`

For a concise endpoint list and error format, see [`docs/API_SPECIFICATION.md`](docs/API_SPECIFICATION.md).

---

## 15. Testing & Verification

### Backend Tests (JUnit 5 + MockMvc + PostgreSQL)
Ensure the `eventora_test` database exists (`docker exec eventora-postgres psql -U eventora -d eventora -c "CREATE DATABASE eventora_test;"`), then run:

```bash
cd backend
./mvnw clean test
```

Covers: organization registration/login, cross-organization IDOR isolation, draft hiding vs. owner preview, dynamic form validation, registration windows, unsafe capacity reduction blocking, 8-thread concurrent last-seat booking race test (`1` succeeded, `7` rejected, zero overbooking), historical label snapshot preservation, media magic-byte upload checks, and CSV formula injection sanitization.

### Frontend Tests (Vitest + React Testing Library)
```bash
cd frontend
npm test
npm run build
```

---

## 16. Security Considerations

- **Password Hashing:** BCrypt (`BCryptPasswordEncoder`).
- **Tenant Isolation:** Organization identity is extracted exclusively from the verified JWT principal (`SecurityUtils.currentOrganizationId()`); client-supplied organization IDs are never accepted.
- **IDOR Prevention:** Every event, builder, analytics, registration, and CSV export endpoint scopes lookups by `findByIdAndOrganizationId(eventId, orgId)`.
- **Concurrency-Safe Capacity:** Registration acquires `PESSIMISTIC_WRITE` (`SELECT ... FOR UPDATE`) on the event and ticket category rows alongside PostgreSQL `CHECK (registered_count >= 0 AND registered_count <= quantity)` constraints.
- **CSV Injection Protection:** Values beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with `'` before RFC-4180 CSV quoting.
- **Media Upload Validation:** Authenticated uploads only, 5MB cap, PNG/JPEG/WEBP magic-byte verification, UUID filenames, and canonical path traversal checks.

---

## 17. Production Deployment

- **Frontend (Vercel / Netlify):** Deploy `frontend/` with build command `npm run build`, output directory `dist`, and `VITE_API_BASE_URL=https://<your-backend-host>/api/v1`. Ensure SPA rewrite (`/* -> /index.html`) is enabled.
- **Backend (Render / Railway):** Deploy `backend/` using `backend/Dockerfile` against managed PostgreSQL, setting strong `JWT_SECRET`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, and SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_AUTH=true`, `SMTP_STARTTLS=true`, `SMTP_USERNAME`, `SMTP_PASSWORD`).
