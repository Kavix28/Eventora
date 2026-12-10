# Eventora — 4-Minute Demonstration Video Script

> **Target Length:** 3:30 – 4:30 minutes  
> **Flow:** Org Sign-Up -> Dashboard -> Create Event -> Landing Page Builder -> Dynamic Form Builder -> Ticket Categories -> Publish -> Public Registration -> Email & Confirmation -> Event Dashboard & CSV Export

## 0:00 – 0:25 | Product Introduction & Organization Sign-Up
- Open the Eventora home page (`/`). Highlight the tagline **Create. Publish. Connect.** and modular SaaS architecture.
- Click **Create Organization Account** (`/register`).
- Fill organization name, email, phone, password, upload an organization logo, and add a description.
- Submit to automatically sign in and land on the Organization Dashboard (`/dashboard`).

## 0:25 – 0:50 | Organization Dashboard & Event Creation (Step 1)
- Walk through the real-time dashboard metrics (`Total Events`, `Active Published Events`, `Total Registrations`, Upcoming/Past Events, Recent Registrations).
- Click **Create Event** (`/dashboard/events/new`).
- Complete Step 1: event name, description, category, date, start/end times, format (`OFFLINE` or `ONLINE`), venue, organizer details, contact info, banner, and logo.
- Click **Save Draft & Continue**.

## 0:50 – 1:50 | No-Code Landing Page Builder (Step 2)
- Demonstrate the 3-panel builder:
  - **Left Panel:** Switch between *Modern Split* and *Classic Editorial* templates; add a new section (`Speakers / Guests`, `FAQs`); reorder sections using Up/Down buttons and drag-and-drop.
  - **Right Panel:** Edit speaker entries, highlights, primary accent color, background color, and typography; upload a custom hero or section image.
  - **Center Panel:** Show instant live preview updates across Desktop and Mobile viewports using the shared `<EventLandingRenderer />`.
- Click **Full Preview** to show secure owner-only preview before publishing, then click **Save & Continue**.

## 1:50 – 2:30 | Dynamic Form Builder & Ticket Categories (Steps 3–4)
- In **Registration Form Builder**, click one-click presets (`College / University`, `Course / Branch`) and add a custom `DROPDOWN` field with custom options and a `NUMBER` field with min/max rules.
- Show the live form preview updating immediately on the right, then click **Save & Continue**.
- In **Ticket Categories**, configure free passes (`General`, `Student Pass`, `VIP`) with category quantities, overall event limit, and registration start/end dates. Click **Save & Review**.

## 2:30 – 3:25 | Publish, Public Page & Attendee Registration
- On Step 5 (**Review & Publish**), click **Publish Event Live** and **Copy Public URL**.
- Open `/event/{slug}` in an **unauthenticated / incognito browser window**.
- Walk down the rendered landing page, select a ticket category showing live remaining seats, test client validation on an empty/invalid field, then submit a valid registration.
- Show the **Registration Confirmation Page** with unique `EVT-...` Registration ID, submitted field snapshot, and **Download QR Pass**.
- Open Mailpit (`http://localhost:8025`) to show the live SMTP confirmation email delivered with the pass link.

## 3:25 – 4:15 | Event Management Dashboard, Filtering & CSV Export
- Return to the organizer dashboard and open **Manage Event** (`/dashboard/events/{id}`).
- Point out updated total registrations, remaining seats, per-category progress bars, and the daily **Registrations Over Time** chart.
- Search participants by name/email, filter by ticket category and date, open the full **Participant Details** modal, and click **Export CSV** to demonstrate dynamic columns and formula-safe export.
