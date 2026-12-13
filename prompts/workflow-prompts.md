# Engineering & TDD Prompts — Overture

This document records the core architectural, Test-Driven Development (TDD), frontend, and deployment prompts used while building **Overture**.

---

## 1. Domain Rules & TDD Backend Scaffolding

> Design a Node.js + TypeScript + Express REST API for an Event Ticket Booking System (`Overture`) with persistent database storage and JWT authentication.
>
> **Requirements:**
> - Follow Red-Green-Refactor TDD: write Vitest unit tests for pure domain rules (`validateTicketCount`, `canBook`, `computeTotal`, `assertCanCancel`, `validateSeatsToAdd`, `parseEventInput`, `parseSearchParams`) and Supertest API integration tests before implementing the services.
> - Implement `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/events`, `GET /api/events/search`, `POST /api/events` (Admin), `PUT /api/events/:id` (Admin), `DELETE /api/events/:id` (Admin), `POST /api/events/:id/book`, `POST /api/events/:id/add-seats` (Admin), `GET /api/bookings/me`, and `POST /api/bookings/:id/cancel`.
> - Enforce unique `event_code` (`409`), whole-number ticket counts (`>= 1` and `<= seats_available`), no booking for past events, price snapshotting at booking time, and owner-only cancellation before the event starts.
> - Use atomic database transactions so concurrent bookings cannot oversell seats.

---

## 2. Industry-Standard Authentication & Role Separation

> Configure role-based access control following real-world ticketing platform standards:
> - Public registration (`POST /api/auth/register`) must strictly create standard `user` (Member) accounts.
> - Provision the system Administrator account on startup from environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`).
> - Provide a single unified `/login` page (`POST /api/auth/login`) that routes Members to `/` and Administrators to `/admin`, hiding admin navigation controls from non-admin users.

---

## 3. BookMyShow-Style React + Tailwind SPA

> Build a responsive React 19 + TypeScript + Tailwind CSS v4 frontend for Overture with a peacock-green and warm brass palette:
> - **Two-tier Header:** Brand logo, global event search bar, city selector (`Mumbai`, `Bengaluru`, `New Delhi`), category quick links, and account navigation.
> - **Event Discovery (`/`):** Auto-scrolling fixed-height Hero Carousel, category and city filters, price/date range filters, sort selector (`Soonest`, `Price: Low to High`, `Price: High to Low`, `Most seats left`), and a **Grid / Calendar** view toggle (`?view=calendar`).
> - **Event Cards & Modals:** Seat availability progress bars, Event Detail modal, and Booking stepper modal disabled when sold out or started.
> - **My Bookings (`/bookings`):** Tabs for Upcoming, Past, and Cancelled bookings, a **Digital QR Ticket Pass** modal (`TicketPassDialog`) with printable pass, 1-click **Google Calendar** link, and Cancel confirmation dialog.
> - **Admin Console (`/admin`):** KPI summary strip, live search and status filter pills (`All`, `Upcoming`, `Low seats`, `Sold out`, `Past`), Create/Edit Event modal, Add Seats modal with quick presets (`+10`, `+25`, `+50`, `+100`), Delete confirmation, and CSV inventory export.

---

## 4. Component & Integration Testing

> Add React Testing Library unit tests for `EventCard` (bookable, sold-out, and past-event states), `BookDialog` (ticket stepper and total price math), `EventFilters`, `EventCalendarView`, `TicketPassDialog` (deterministic QR matrix), Google Calendar URL generation, and CSV export.

---

## 5. Cloud Deployment (Vercel + Neon PostgreSQL)

> Add a dual SQLite / PostgreSQL (`pg`) database adapter (`DbClient`) so local development and Vitest tests use SQLite while production connects to Neon PostgreSQL via `DATABASE_URL`. Configure `api/index.ts` and `vercel.json` for serverless API routing and SPA fallback rewrites on Vercel.
