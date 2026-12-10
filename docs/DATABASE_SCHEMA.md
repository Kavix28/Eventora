# Eventora — Database Schema Design

> **Engine:** PostgreSQL 16 (via Flyway `V1__init_schema.sql`)

## 1. Entity Relationship Diagram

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
        timestamptz created_at
        timestamptz updated_at
    }

    EVENTS {
        uuid id PK
        uuid organization_id FK
        varchar name
        varchar slug UK
        text description
        varchar category
        date event_date
        time start_time
        time end_time
        varchar mode
        varchar venue
        text organizer_details
        varchar contact_info
        varchar banner_url
        varchar logo_url
        varchar promo_video_url
        jsonb gallery_urls
        varchar status
        boolean registration_closed
        timestamptz registration_start_at
        timestamptz registration_end_at
        int max_registrations
        int registered_count
        timestamptz published_at
        timestamptz created_at
        timestamptz updated_at
    }

    EVENT_LANDING_PAGES {
        uuid event_id PK,FK
        varchar template
        jsonb config
        timestamptz updated_at
    }

    REGISTRATION_FORM_FIELDS {
        uuid id PK
        uuid event_id FK
        varchar field_key
        varchar label
        varchar field_type
        boolean required
        varchar placeholder
        jsonb options
        jsonb validation_rules
        int sort_order
    }

    TICKET_CATEGORIES {
        uuid id PK
        uuid event_id FK
        varchar name
        varchar description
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
        varchar ticket_category_name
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
        int sort_order
    }
```

## 2. Key Design & Concurrency Decisions

- **Atomic Capacity Enforcement:** Public registrations acquire a PostgreSQL pessimistic write lock (`SELECT ... FOR UPDATE`) on the target `events` row first, then `ticket_categories` row, verifying event status, window, event limit, and category quota before incrementing counters and inserting the registration.
- **Database Safety Nets:** `CHECK (registered_count >= 0 AND registered_count <= quantity)` on `ticket_categories` and partial unique index `UNIQUE (event_id, LOWER(attendee_email)) WHERE attendee_email <> ''` on `registrations`.
- **Historical Stability:** `registration_answers` snapshots `field_label_snapshot` and `field_type` alongside immutable `field_key`.
