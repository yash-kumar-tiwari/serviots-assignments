# Serviots - Co-working Space Booking System

A full-stack co-working space desk and room booking system built with Express 5, MongoDB, and Next.js 16.

## Overview

Members can browse available spaces, check real-time availability, and book desks or meeting rooms. Admins manage spaces, approve or reject bookings, and schedule maintenance windows. The system handles concurrent booking conflicts through a pessimistic per-space locking strategy.

## Features

### Visitor
- Browse available spaces with search, filter, and pagination
- View space details and real-time availability calendar
- Register and sign in

### Member
- Book desks and meeting rooms
- View and cancel upcoming bookings
- Dashboard with booking stats and filters

### Admin
- Full CRUD for spaces (desks and meeting rooms)
- Booking queue with approve/reject workflow
- Automatic rejection of overlapping pending bookings on approval (safety net)
- Maintenance window scheduling with overlap prevention (including live bookings)
- Dashboard with system-wide stats

## Architecture

```
Next.js 16 (App Router)
    |
    Axios + React Query
    |
Express 5 API
    |
    Controllers / Services
    |
Mongoose ODM
    |
MongoDB
```

## Tech Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express 5.2.1
- **Database:** MongoDB with Mongoose 9
- **Auth:** JWT (access + refresh tokens with rotation)
- **Validation:** Zod 4
- **Security:** Helmet, CORS, bcrypt, httpOnly cookies, rate limiting
- **Testing:** Jest + Supertest

### Frontend
- **Framework:** Next.js 16 (App Router)
- **React:** 19
- **Styling:** Tailwind CSS 4
- **Components:** shadcn/ui (Radix)
- **State:** TanStack Query v5
- **Forms:** React Hook Form + Zod
- **HTTP:** Axios with interceptors

## Repository Structure

```
serviots-assignment/
├── client/                    # Next.js frontend
│   ├── src/
│   │   ├── app/               # Route groups (admin, auth, member, public)
│   │   ├── components/        # UI components (shadcn, layout, shared)
│   │   ├── contexts/          # Auth context
│   │   ├── lib/               # API client, services, utils
│   │   └── schemas/           # Zod validation schemas
├── server/                    # Express API
│   ├── src/
│   │   ├── config/            # Environment validation, DB connection
│   │   ├── controllers/       # Route handlers
│   │   ├── middleware/        # Auth, rate limiter, error handler
│   │   ├── models/            # Mongoose schemas
│   │   ├── routes/            # Express routes
│   │   ├── seeds/             # Database seeding
│   │   ├── services/          # Business logic (space locking)
│   │   ├── utils/             # Error handling, overlap detection, tokens
│   │   └── validators/        # Zod request validation
│   ├── tests/                 # Jest test suites
│   └── docs/                  # OpenAPI/Swagger specification
└── README.md
```

## Setup

### Prerequisites

- Node.js 20+
- MongoDB 7+ (local or Atlas)

### Local Development

```bash
git clone <repo-url>
cd serviots-assignment

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install

# Return to root
cd ..
```

### Environment Variables

Copy the example environment file:

```bash
cp .env.example server/.env
cp .env.example client/.env
```

Edit `server/.env` with your values:

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/serviots-booking` |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens | (required) |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens | (required) |
| `ACCESS_TOKEN_EXPIRES_IN` | Access token lifetime | `15m` |
| `REFRESH_TOKEN_EXPIRES_IN` | Refresh token lifetime | `7d` |
| `CLIENT_URL` | Frontend origin(s) for CORS; comma-separated for multiple | `http://localhost:3000` |

Edit `client/.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL | `http://localhost:5000/api` |

### Run

```bash
npm run dev
```

This starts both the server (port 5000) and client (port 3000) concurrently.

Individual commands:

```bash
npm run server    # Seed DB, then API only
npm run client    # Frontend only
npm run build     # Production build (client)
npm run test      # Backend tests
npm run seed      # Seed database only (also runs automatically before server start)
```

### Seed

Demo data is loaded **automatically before the API starts** (`npm run server`, `npm run dev`, `npm start`). You can also run it alone:

```bash
npm run seed
```

Each seed run **wipes** users/spaces/bookings/maintenance and reloads the demo dataset (handy for a clean QA reset; avoid if you need to keep local test data across restarts).

#### Demo accounts

| Role | Email | Password | Use for |
|------|-------|----------|---------|
| Admin | admin@serviots.com | Admin123! | Spaces, maintenance, approve/reject |
| Member A | member@serviots.com | Member123! | Book, cancel, dashboard |
| Member B | member2@serviots.com | Member123! | Second member / ownership checks |

#### What gets seeded

- **Spaces:** desks + meeting rooms, including **Hot Desk B** and **Huddle Room** left free for new bookings, plus one **inactive** space (admin-only via `includeAll`)
- **Maintenance:** past, upcoming, near-term (blocks availability), and adjacent half-open window
- **Bookings:** pending, approved, rejected, and cancelled across both members (local 09:00–18:00 hours)

#### Suggested smoke checklist

1. Visitor: browse `/spaces`, open Hot Desk B availability
2. Member A: book Hot Desk B or Huddle Room → appears as pending
3. Admin: approve/reject the pending queue
4. Member A: cancel the approved Hot Desk A booking (tomorrow morning)
5. Admin: open maintenance list; confirm inactive space with admin space list

Admin/Member A emails and passwords can be overridden with `SEED_ADMIN_*` / `SEED_MEMBER_*` in `server/.env`.

## Authentication

### Token Strategy

- **Access Token:** Short-lived JWT (15 min) sent in `Authorization: Bearer <token>` header
- **Refresh Token:** Long-lived JWT (7 days) stored as httpOnly cookie, rotated on every refresh

### Refresh Flow

```
1. Client sends request with expired access token
2. Server returns 401 TOKEN_EXPIRED
3. Client interceptor calls POST /auth/refresh
4. Server validates refresh token from cookie
5. Server checks refresh token hash matches stored hash
6. Server issues new access token + new refresh token (rotation)
7. Old refresh token is invalidated
8. Original request is retried with new access token
```

### Security

- Refresh token reuse detection: if the stored hash doesn't match, all tokens for that user are revoked
- Logout clears both the cookie and the stored hash
- Passwords are hashed with bcrypt (12 rounds)
- `passwordHash` and `refreshTokenHash` are `select: false` in the User model

## Booking Lifecycle

```
pending  →  approved  (admin action)
       →  rejected   (admin action, or auto-reject safety net / space deactivation)
       →  cancelled  (member action, future bookings only)

approved →  cancelled  (member action, future bookings only)

rejected / cancelled → terminal
```

### Pending holds the slot

A `pending` booking reserves the time slot the same way an `approved` booking does. A second overlapping create for the same space returns `409 BOOKING_CONFLICT`. Adjacent half-open intervals (e.g. 09:00–11:00 and 11:00–12:00) are allowed.

### Auto-reject on approval

When an admin approves a booking, any overlapping `pending` bookings for the same space are rejected as a defensive safety net (for example seeded or legacy data). Under normal API use, overlapping pendings cannot be created.

### Soft-delete (deactivate) spaces

Spaces are deactivated (`isActive: false`) rather than hard-deleted. Effects:

- Inactive spaces are hidden from public listings
- New bookings and new maintenance windows are blocked
- Pending bookings for that space are auto-rejected
- Approved bookings remain for history; members can still cancel future approved bookings
- `includeAll=true` on `GET /api/spaces` is honored only for authenticated admins

## Conflict Detection

Bookings use **half-open intervals** `[startAt, endAt)`:

```
existing.startAt < new.endAt  AND  existing.endAt > new.startAt
```

This means:
- **Adjacent bookings are allowed:** 09:00–11:00 and 11:00–12:00 do not conflict
- **Partial overlaps are rejected:** 09:00–11:00 and 10:00–12:00 conflict
- **Full containment is rejected:** 09:00–14:00 and 10:00–11:00 conflict

The same logic applies to maintenance windows. Maintenance create/update is also rejected when the window overlaps a live (`pending` or `approved`) booking (`409 MAINTENANCE_BOOKING_CONFLICT`).

## Concurrency Strategy

The system uses **pessimistic per-space locking** via the `SpaceLock` MongoDB collection:

```
SpaceLock collection
├── unique index on { space }
└── TTL cleanup for stale locks (30s)
```

### How it works

1. **Acquire lock:** `SpaceLock.create({ space })` — the unique index guarantees only one document per space. If a lock already exists, the insert throws a duplicate key error (code 11000), which is caught and converted to a `409 BOOKING_CONFLICT` response.

2. **Check conflicts:** Under the lock, the system queries for overlapping bookings and maintenance windows. If a conflict exists, the operation is rejected.

3. **Create/update booking:** The booking is created or updated while the lock is held.

4. **Release lock:** `SpaceLock.deleteOne({ space })` removes the lock document.

5. **Stale lock cleanup:** Before acquiring, any locks older than 30 seconds are removed to prevent deadlocks from crashed processes.

This ensures that **exactly one booking** succeeds for any given time slot, even under 10+ simultaneous requests. The same lock protects both booking creation and admin approval/rejection flows.

### Why not optimistic?

Optimistic concurrency (version fields) would require retry logic and still risks partial failures under high contention. The per-space lock is simple, deterministic, and handles the exact requirement: serializing all booking operations for a single space.

## Indexes

| Collection | Index | Purpose |
|-----------|-------|---------|
| User | `email` (unique) | Login lookup, duplicate prevention |
| Space | `{ type, capacity, isActive }` | Filtered listing queries |
| Booking | `{ space, startAt, endAt }` | Overlap detection queries |
| Booking | `{ user, status }` | My bookings with status filter |
| Booking | `{ status, startAt }` | Admin queue sorted by date |
| MaintenanceWindow | `{ space, startAt, endAt }` | Overlap detection queries |
| SpaceLock | `{ space }` (unique) | Pessimistic locking mechanism |

## API Documentation

Full OpenAPI 3.0.3 specification:

```bash
server/src/docs/swagger.json
```

### Endpoints Summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /api/health | Public | Health check |
| POST | /api/auth/register | Public | Register member |
| POST | /api/auth/login | Public | Login |
| POST | /api/auth/refresh | Public | Rotate tokens |
| POST | /api/auth/logout | Public | Logout |
| GET | /api/auth/me | Authenticated | Current user |
| GET | /api/spaces | Public | List spaces |
| GET | /api/spaces/:id | Public | Space details |
| GET | /api/spaces/:id/availability | Public | Day availability |
| POST | /api/spaces | Admin | Create space |
| PATCH | /api/spaces/:id | Admin | Update space |
| DELETE | /api/spaces/:id | Admin | Deactivate space |
| POST | /api/bookings | Member | Create booking |
| GET | /api/bookings/my | Authenticated | My bookings |
| GET | /api/bookings/:id | Owner/Admin | Booking details |
| PATCH | /api/bookings/:id/cancel | Owner | Cancel booking |
| GET | /api/admin/bookings | Admin | List all bookings |
| PATCH | /api/admin/bookings/:id/approve | Admin | Approve booking |
| PATCH | /api/admin/bookings/:id/reject | Admin | Reject booking |
| GET | /api/admin/maintenance | Admin | List maintenance |
| POST | /api/admin/maintenance | Admin | Create window |
| PATCH | /api/admin/maintenance/:id | Admin | Update window |
| DELETE | /api/admin/maintenance/:id | Admin | Delete window |

## Testing

```bash
npm run test
```

4 test suites with 142 tests:

| Suite | Tests | Coverage |
|-------|-------|----------|
| Auth | 33 | Register, login, tokens, refresh, logout, authorization |
| Spaces | 36 | CRUD, availability, filters, validation, authorization, includeAll, deactivate cascade |
| Maintenance | 31 | CRUD, overlap, booking conflicts, authorization, validation |
| Bookings | 42 | CRUD, overlap rules, cancellation, approval, auto-reject, concurrency |

Concurrency tests send 8-10 simultaneous requests and verify exactly 1 succeeds.

## Deployment

### Backend (Render)

| Setting | Value |
|--------|--------|
| Root Directory | `server` |
| Build Command | `npm install` (or `npm install; npm run build`) |
| Start Command | `npm start` |
| Health Check Path | `/health` |

**Environment variables (Dashboard):**

| Variable | Notes |
|----------|--------|
| `MONGODB_URI` | Atlas connection string |
| `JWT_ACCESS_SECRET` | required |
| `JWT_REFRESH_SECRET` | required |
| `CLIENT_URL` | frontend origin(s), comma-separated — e.g. `https://app.vercel.app,https://www.example.com` |
| `NODE_ENV` | `production` |
| `PORT` | **do not set** — Render injects this (often `10000`) |

If you set `PORT=5000` from `.env.example`, deploys can hang “in progress” because Render’s proxy/health checks expect the platform `PORT`. Delete `PORT` from the Render env list and redeploy.

The API binds to `0.0.0.0` and exposes `GET /health` for Render.

Note: `npm start` reseeds and **wipes** demo data on every restart. For persistent data, start with `node src/server.js` instead.

### Backend (general)
- Deploy to any Node.js hosting (Railway, Render, Fly.io)
- Set `NODE_ENV=production` and secure JWT secrets
- Use MongoDB Atlas for production database

### Frontend
- Deploy to Vercel, Netlify, or any static hosting
- Set `NEXT_PUBLIC_API_URL` to your production API URL
- For Render as a separate Web Service: Root Directory `client`, Build `npm install; npm run build`, Start `npm start`

## Trade-offs

- **Pessimistic locking over optimistic:** Chosen because booking conflicts must be prevented deterministically without retry loops. The per-space lock is simpler and more predictable than version-based optimistic concurrency for this use case.
- **Half-open intervals:** Using `[start, end)` instead of `[start, end]` means adjacent bookings (e.g., 09:00–11:00 and 11:00–12:00) are allowed. This is standard for time-slot systems.
- **Refresh token rotation:** Every refresh issues a new refresh token and invalidates the old one. This prevents refresh token replay attacks but means a single browser session is enforced.
- **Soft delete for spaces:** Spaces are deactivated (`isActive: false`) rather than deleted, preserving referential integrity with existing bookings. Pending bookings are rejected on deactivate; approved history is kept.
- **Pending holds the slot:** Overlapping create requests for the same space fail with `409` so concurrency stays simple and deterministic. Auto-reject on approve remains as a safety net.
- **Maintenance vs bookings:** Admins cannot schedule maintenance over live bookings; cancel or reject those bookings first.
- **No MongoDB transactions:** The SpaceLock pattern provides sufficient consistency guarantees for the booking flow without requiring replica sets needed for multi-document transactions.
