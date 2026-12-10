CREATE TABLE organizations (
    id UUID PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(160) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    logo_url VARCHAR(500),
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_organizations_email_lower ON organizations (LOWER(email));

CREATE TABLE events (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    category VARCHAR(80) NOT NULL,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    mode VARCHAR(20) NOT NULL CHECK (mode IN ('ONLINE', 'OFFLINE')),
    venue VARCHAR(300) NOT NULL,
    organizer_details TEXT NOT NULL,
    contact_info VARCHAR(255) NOT NULL,
    banner_url VARCHAR(500),
    logo_url VARCHAR(500),
    promo_video_url VARCHAR(500),
    gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'CANCELLED')),
    registration_closed BOOLEAN NOT NULL DEFAULT FALSE,
    registration_start_at TIMESTAMPTZ,
    registration_end_at TIMESTAMPTZ,
    max_registrations INTEGER CHECK (max_registrations IS NULL OR max_registrations > 0),
    registered_count INTEGER NOT NULL DEFAULT 0 CHECK (registered_count >= 0),
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_org_created ON events (organization_id, created_at DESC);
CREATE INDEX idx_events_status_date ON events (status, event_date);

CREATE TABLE event_landing_pages (
    event_id UUID PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
    template VARCHAR(40) NOT NULL DEFAULT 'MODERN',
    config JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE registration_form_fields (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    field_key VARCHAR(80) NOT NULL,
    label VARCHAR(150) NOT NULL,
    field_type VARCHAR(30) NOT NULL CHECK (
        field_type IN ('SHORT_TEXT', 'LONG_TEXT', 'EMAIL', 'PHONE', 'NUMBER', 'DROPDOWN', 'RADIO', 'CHECKBOX', 'DATE')
    ),
    required BOOLEAN NOT NULL DEFAULT FALSE,
    placeholder VARCHAR(200),
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    validation_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    sort_order INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, field_key)
);

CREATE INDEX idx_form_fields_event_order ON registration_form_fields (event_id, sort_order);

CREATE TABLE ticket_categories (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(300),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    registered_count INTEGER NOT NULL DEFAULT 0 CHECK (registered_count >= 0 AND registered_count <= quantity),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, name)
);

CREATE INDEX idx_ticket_categories_event_order ON ticket_categories (event_id, sort_order);

CREATE TABLE registrations (
    id UUID PRIMARY KEY,
    registration_code VARCHAR(32) NOT NULL UNIQUE,
    confirmation_token UUID NOT NULL UNIQUE,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    ticket_category_id UUID NOT NULL REFERENCES ticket_categories(id) ON DELETE RESTRICT,
    ticket_category_name VARCHAR(100) NOT NULL,
    attendee_name VARCHAR(200) NOT NULL DEFAULT '',
    attendee_email VARCHAR(255) NOT NULL DEFAULT '',
    attendee_phone VARCHAR(40) NOT NULL DEFAULT '',
    email_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (email_status IN ('PENDING', 'SENT', 'FAILED', 'SKIPPED')),
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_registrations_event_date ON registrations (event_id, registered_at DESC);
CREATE INDEX idx_registrations_category ON registrations (ticket_category_id);
CREATE UNIQUE INDEX uq_registrations_event_email ON registrations (event_id, LOWER(attendee_email)) WHERE attendee_email <> '';

CREATE TABLE registration_answers (
    id UUID PRIMARY KEY,
    registration_id UUID NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
    field_key VARCHAR(80) NOT NULL,
    field_label_snapshot VARCHAR(150) NOT NULL,
    field_type VARCHAR(30) NOT NULL,
    answer_value JSONB NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_registration_answers_reg ON registration_answers (registration_id, sort_order);
