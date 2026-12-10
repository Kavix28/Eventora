# Eventora — System Architecture

> **Status:** Preliminary Baseline (Awaiting Assignment PDF for domain details)

## 1. Architectural Style

Eventora is designed as a **modular monolith** with a decoupled Single Page Application (SPA) frontend and a layered, feature-modular REST API backend backed by PostgreSQL.

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend:** Java 21 + Spring Boot + Maven + Spring Security + Spring Data JPA + Flyway
- **Database:** PostgreSQL
- **Avoided Complexity:** No microservices, message brokers, distributed caches, or orchestration layers unless explicitly required by the assignment PDF.

## 2. High-Level Request Flow

```mermaid
flowchart LR
    User["Organizer / Attendee Browser"] -->|"HTTPS / SPA"| FE["React + Vite Frontend"]
    FE -->|"REST JSON (/api/v1) + JWT"| Sec["Spring Security Filter Chain"]
    Sec --> Mod["Modular Monolith (auth, organization, event, registration, dashboard)"]
    Mod --> JPA["Spring Data JPA / Hibernate"]
    JPA --> DB[("PostgreSQL (Flyway Managed)")]
```

## 3. Repository & Backend Module Structure

```text
Eventora/
├── frontend/
│   ├── src/
│   │   ├── assets/        # Static assets
│   │   ├── components/    # Shared UI primitives & shadcn/ui components
│   │   ├── features/      # Feature-scoped UI modules (pending PDF scope)
│   │   ├── hooks/         # Shared React hooks
│   │   ├── layouts/       # Public & protected dashboard layouts
│   │   ├── pages/         # Route page components
│   │   ├── services/      # Centralized Axios client & API modules
│   │   ├── schemas/       # Zod validation schemas
│   │   ├── types/         # Shared TypeScript interfaces
│   │   ├── utils/         # Formatting & helper utilities
│   │   └── routes/        # Route definitions & auth guards
│   └── tests/             # Frontend unit/component tests
├── backend/
│   ├── src/main/java/com/eventora/
│   │   ├── auth/          # Authentication endpoints, JWT issuance, credential verification
│   │   ├── organization/  # Organization entity, membership, profile management
│   │   ├── event/         # Event lifecycle, publishing, public retrieval
│   │   ├── registration/  # Public attendee registration & organizer management
│   │   ├── dashboard/     # Aggregated metrics & analytics queries
│   │   ├── security/      # JWT filter, SecurityFilterChain, tenant principal context
│   │   ├── config/        # CORS, OpenAPI, Jackson, Clock/time config
│   │   ├── exception/     # Global exception handler & consistent error envelope
│   │   └── common/        # Shared base audit fields, pagination, utilities
│   ├── src/main/resources/
│   │   ├── db/migration/  # Versioned Flyway SQL migrations
│   │   └── application.yml
│   └── src/test/          # JUnit 5 & Mockito unit/integration tests
├── docs/                  # Architecture, specs, plans, progress logs
└── .github/workflows/     # CI build & test workflows
```

## 4. Cross-Cutting Engineering Standards

- **Tenant Isolation:** Organization context is derived exclusively from the authenticated security principal (`SecurityContext`), never trusted blindly from request parameters or payloads.
- **DTO Boundary:** Controllers accept validated request DTOs (`@Valid`) and return response DTOs; JPA entities never cross the HTTP boundary.
- **Persistence Discipline:** Flyway owns schema evolution (`ddl-auto: validate` in production/runtime). Critical mutations (such as capacity-checked registration) execute within `@Transactional` boundaries.
- **Centralized Error Handling:** `@RestControllerAdvice` maps validation, auth, conflict, and not-found exceptions into a uniform error response structure.
- **Timezone Handling:** Persist timestamps as UTC (`TIMESTAMPTZ` / `Instant` or `OffsetDateTime`); render in local/event timezone in the frontend.

## 5. Observed Development Environment

Inspection on `2026-12-10`:

- **Available locally:** Node.js `v26.13.0`, npm `11.20.0`, Git `2.56.0.windows.4`, Docker `29.9.2`, Python `3.12.10`.
- **Missing / needs setup before local Java build:** JDK 21 (`java` on PATH currently resolves to Oracle Java 8 path / `jre-1.8`), Maven (`mvn` not on PATH; Maven Wrapper `mvnw` or Docker multi-stage build can be used), and PostgreSQL client (`psql` not on PATH; Docker Compose PostgreSQL container can be used).
