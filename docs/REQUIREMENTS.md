# Eventora — Requirements Analysis

> **Source of Truth:** `assignment.pdf` (Addon Shareware Private Limited — Hiring Assignment: Event Management & Registration Platform, Dec 8, 2026)  
> **Deadline:** 11 December 2026, 11:59 PM IST

## 1. Requirement Traceability Matrix & Priority

| Req ID | PDF Module | Requirement Summary | Priority | Status |
| --- | --- | --- | --- | --- |
| REQ-01 | Module 1 | Organization sign-up (name, email, phone, password, logo, description), login, logout | P0 | Pending |
| REQ-02 | Module 1 | Strict server-side org isolation on every protected resource (JWT-derived org) | P0 | Pending |
| REQ-03 | Module 2 | Org dashboard: total events, active events, total registrations, upcoming & past events, recent registrations, create quick action | P0 | Pending |
| REQ-04 | Module 3 | Step-by-step event creation (basic details, date/times, venue/online-offline, organizer & contact info, banner & logo, persistent drafts) | P0 | Pending |
| REQ-05 | Module 4 | No-code landing page builder (3-panel editor, >=1 template, headings/description/highlights/media, 7 section types, add/remove/up-down reorder, colors/fonts, live & pre-publish preview, shared renderer, persistent JSONB) | P0 | Pending |
| REQ-06 | Module 5 | Dynamic registration form builder (9 field types, presets, add/remove/label/required/options, preview, stable field keys, label snapshots, frontend+backend validation) | P0 | Pending |
| REQ-07 | Module 6 | Free ticket categories & capacity (multiple categories, quantity, max event limit, reg start/end dates, remaining seats, automatic & atomic closure/locking) | P0 | Pending |
| REQ-08 | Module 7 | Publishing & public URL `/event/{slug}` (publish, unpublish, close/reopen registrations, copy URL, owner preview, unauthenticated public view) | P0 | Pending |
| REQ-09 | Module 8 | Participant registration (save all fields + ticket + registration ID, confirmation page, SMTP confirmation email without losing DB write on failure) | P0 | Pending |
| REQ-10 | Module 9 | Event management dashboard (stats, category breakdown, seats remaining, participant list & detail view, search name/email/phone, filter category/date, CSV export with formula-injection protection, event actions & safe capacity edits) | P0 | Pending |
| REQ-11 | Module 11 | Responsive UI/UX (mobile/tablet/desktop, loading/empty/error states, validation, confirmation dialogs) | P0 | Pending |
| REQ-12 | Deliverables | Docker Compose, `.env.example`, Git commit history, README (ER/arch diagrams, creds, assumptions), `docs/DEMO_SCRIPT.md`, tests | P1 | Pending |
| REQ-13 | Bonus | Drag-and-drop section ordering, 2nd landing page template, registrations-over-time chart, downloadable QR ticket, min/max validation rules, multi-image/promo video | P2 | Pending |
| REQ-14 | Bonus (Module 10) | Platform admin panel (separate admin login, view orgs/events/totals, toggle org active, takedown event) | P2 | Pending |

## 2. Documented Reasonable Assumptions

1. **Organization as Account Principal:** Sign-up collects organization details and credentials directly (`organizations` table) so each organization authenticates with its email/password and manages its own isolated workspace without unneeded multi-user RBAC complexity.
2. **Event Timezone:** Event dates/times represent the event's local schedule while audit and registration timestamps (`registration_start_at`, `registration_end_at`, `registered_at`, `created_at`, `updated_at`) are stored in UTC `TIMESTAMPTZ` and formatted clearly in the UI.
3. **Form Versioning & Snapshots:** Each form field uses an immutable `field_key` generated on creation. Submitted answers store `field_key`, `field_label_snapshot`, `field_type`, and `answer_value` in `registration_answers`, preserving historical meaning even if an organizer renames or removes fields later.
4. **Participant Search & Email Delivery Extraction:** On registration submission, the backend validates all dynamic fields and extracts normalized `attendee_name`, `attendee_email`, and `attendee_phone` from matching standard keys/types (`EMAIL`, `PHONE`, `full_name`/first text field) for indexed searching, duplicate-per-event email prevention, and SMTP confirmation delivery.
5. **Email Delivery Isolation:** SMTP failures (e.g., invalid recipient or temporary Mailpit/SMTP outage) are caught after transaction commit and recorded in `registrations.email_status` (`SENT` / `FAILED` / `SKIPPED`), never rolling back a committed seat reservation.
6. **File Storage:** Uploaded logos, banners, and speaker/sponsor images are stored on local disk (`UPLOAD_DIR`) with MIME/extension/size validation and UUID filenames, served via `/api/v1/media/{filename}`.
