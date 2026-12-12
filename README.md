# Encore — Event Ticket Booking System

A full-stack Event Ticket Booking System built following Test-Driven Development (TDD) and clean architecture principles. Users can register, sign in with JWT authentication, browse and search upcoming events, book tickets with atomic seat locking, and cancel bookings. Administrators can create, edit, delete events, and allocate additional seats.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Radix UI
- **Backend:** Node.js, TypeScript, Express 5, Zod
- **Database:** SQLite (`node:sqlite`) with WAL mode, foreign keys, and `BEGIN IMMEDIATE` atomic transactions
- **Authentication:** JWT Bearer tokens (`jsonwebtoken`) and `bcryptjs` password hashing
- **Testing:** Vitest, Supertest, React Testing Library

## Project Structure

```text
encore/
├── backend/
│   ├── src/
│   │   ├── config/        # Environment configuration
│   │   ├── db/            # SQLite schema, WAL setup, and initial seed events
│   │   ├── domain/        # Pure business rules & domain error types
│   │   ├── middleware/    # JWT auth, admin guard, and error envelope handler
│   │   ├── routes/        # Express REST routers (/api/auth, /api/events, /api/bookings)
│   │   ├── services/      # Transactional business logic (auth, events, bookings)
│   │   ├── app.ts         # Express app factory
│   │   └── server.ts      # HTTP server & production static serving
│   └── tests/             # Domain unit tests & Supertest API integration tests
├── frontend/
│   ├── public/images/     # Local editorial event photography
│   └── src/
│       ├── components/    # Reusable UI primitives and feature dialogs/cards
│       ├── hooks/         # React auth context and query hooks
│       ├── lib/           # Typed REST API client, formatters, and shared rules
│       ├── pages/         # Route pages (Home, Login, Register, Bookings, Admin)
│       └── test/          # Frontend component & routing tests
├── prompts/               # Raw AI conversation exports for submission
├── test-report.txt        # Latest Vitest verbose output
└── package.json           # Root scripts to run dev, build, lint, and tests
```

## API Endpoints

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new member account (`user` role) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT Bearer token |
| `POST` | `/api/auth/login/user` | Public | Member sign-in portal (enforces `user` role) |
| `POST` | `/api/auth/login/admin` | Public | Administrator sign-in portal (enforces `admin` role) |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user profile |
| `GET` | `/api/events` | Protected | List upcoming events (`?all=true` for admins) |
| `GET` | `/api/events/search` | Protected | Filter by `q`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `event_code`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book `{ "tickets": N }` atomically |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": N }` to an event |
| `GET` | `/api/bookings/me` | Protected | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel booking before event start and release seats |

All errors return a consistent JSON envelope:

```json
{
  "error": {
    "code": "NOT_ENOUGH_SEATS",
    "message": "Not enough seats available."
  }
}
```

## Setup & Run Locally

### Prerequisites
- Node.js 22+ (tested on Node v24)
- npm 10+

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
```

On startup, the backend automatically provisions the system Administrator account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env` (default: `admin@encore.events` / `Admin@1234`), while public registration (`/register`) always creates standard Member accounts.

### 3. Run in development mode (API + Frontend)

```bash
npm run dev
```

- Frontend dev server: `http://localhost:5173` (proxies `/api/*` to `http://localhost:4000`)
- Backend API server: `http://localhost:4000`

### 4. Production build & run

```bash
npm run build
npm start
```

Serves both the REST API and the compiled React SPA from `http://localhost:4000`.

### 5. Run tests & type checks

```bash
npm test
npm run lint
```

## Test Report

The latest full test suite passed **50 of 50 tests** (35 backend unit & Supertest API integration tests + 15 frontend component, media & routing tests). See [test-report.txt](./test-report.txt) for the full verbose output.

## Screenshots

_Add screenshots of the event dashboard, booking modal, My Bookings page, and Admin console before final submission._

## My AI Usage

- **AI Tools Used:** Gemini / AI coding assistant.
- **How I Used Them:**
  - Designed the REST API contract, SQLite schema, and atomic transaction boundaries for seat booking and cancellation.
  - Practiced TDD by generating unit and Supertest integration test cases for business rules (unique event codes, whole-number ticket counts, past-event rejection, ownership-checked cancellation, and admin authorization) before wiring up the Express services.
  - Migrated and structured the React + Tailwind CSS frontend SPA, typed API client, and responsive booking/admin views.
- **Reflection:** AI significantly accelerated boilerplate setup, TypeScript type alignment between backend and frontend, and edge-case test generation. Every generated business rule, SQL transaction, and authorization check was reviewed and verified against the automated test suite and live API checks.

