# Eventora — API Specification

> **Base Path:** `/api/v1` | **OpenAPI Docs:** `/swagger-ui.html` | **Auth:** `Authorization: Bearer <jwt>`

## 1. Endpoints Overview

### Authentication & Organization (`/api/v1/auth`, `/api/v1/organization`)
- `POST /api/v1/auth/register` — Register organization (returns JWT + organization summary)
- `POST /api/v1/auth/login` — Authenticate organization (returns JWT + organization summary)
- `POST /api/v1/auth/logout` — Stateless logout acknowledgment
- `GET /api/v1/organization/me` — Get current authenticated organization profile
- `PUT /api/v1/organization/me` — Update current organization profile (name, phone, description, logo)

### Media (`/api/v1/media`)
- `POST /api/v1/media/upload` — Upload validated image (PNG/JPEG/WEBP, max 5MB); returns `{ url }` (accessible for signup logo or authenticated organizer uploads)
- `GET /api/v1/media/{filename}` — Serve stored media asset safely

### Dashboard (`/api/v1/dashboard`)
- `GET /api/v1/dashboard/overview` — Returns real DB metrics (`totalEvents`, `activeEvents`, `totalRegistrations`, `upcomingEvents`, `pastEvents`, `recentRegistrations`)

### Events & Builders (`/api/v1/events`, owned by authenticated org)
- `GET /api/v1/events` — List org events (filterable by `status`, `q`)
- `POST /api/v1/events` — Create draft event (auto-seeds default landing page config, standard registration fields, and General ticket category)
- `GET /api/v1/events/{eventId}` — Get full event details, landing page, form fields, ticket categories
- `PUT /api/v1/events/{eventId}` — Update event basic details & media
- `DELETE /api/v1/events/{eventId}` — Delete event (with guard/confirmation)
- `PUT /api/v1/events/{eventId}/landing-page` — Save landing page template & JSON config
- `PUT /api/v1/events/{eventId}/form-fields` — Replace/sync dynamic registration form fields (preserving existing `fieldKey`s)
- `PUT /api/v1/events/{eventId}/ticket-categories` — Save ticket categories & registration limits/windows (blocks reducing capacity below existing registrations)
- `POST /api/v1/events/{eventId}/publish` — Validate readiness and publish event
- `POST /api/v1/events/{eventId}/unpublish` — Revert published event to draft
- `POST /api/v1/events/{eventId}/cancel` — Cancel event
- `POST /api/v1/events/{eventId}/registration-status` — Close or reopen registrations (`{ closed: boolean }`)
- `GET /api/v1/events/{eventId}/preview` — Owner-only preview payload (works for `DRAFT` and `PUBLISHED`)

### Event Management & Participants (`/api/v1/events/{eventId}/registrations`)
- `GET /api/v1/events/{eventId}/analytics` — Per-event stats, category counts, seats remaining, daily trend
- `GET /api/v1/events/{eventId}/registrations` — Paginated participant list (`q`, `categoryId`, `fromDate`, `toDate`)
- `GET /api/v1/events/{eventId}/registrations/{regId}` — Full participant detail & answer snapshots
- `GET /api/v1/events/{eventId}/registrations/export` — Formula-injection-safe CSV export with dynamic columns

### Public Event & Registration (`/api/v1/public`)
- `GET /api/v1/public/events/{slug}` — Public event landing page, form fields, ticket categories, and availability (`404` if draft/missing)
- `POST /api/v1/public/events/{slug}/register` — Concurrency-safe registration submission with dynamic form validation & confirmation email trigger
- `GET /api/v1/public/registrations/{confirmationToken}` — Fetch confirmation summary & ticket details by unguessable UUID token
