# Backend

NestJS (Node + TypeScript) API for the Concert Ticket Booking app, backed by **Postgres** (transactional store) and **Redis** (availability cache).

## Prerequisites

- Node.js 20+ and npm
- PostgreSQL reachable from this machine (default: `booking` db on `:5432`)
- Redis reachable from this machine (default: `:6379`)

No local Postgres/Redis? Spin up both with Docker:

```bash
docker run -d --name booking-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=booking -p 5432:5432 postgres:16
docker run -d --name booking-redis -p 6379:6379 redis:7
```

## 1. Configure environment

```bash
cp .env.example .env
```

Edit `.env` to match your local Postgres/Redis credentials:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` / `production` — affects logging and seed safety checks |
| `ORIGIN` | CORS origin allowed to call this API — set to the frontend's URL (`http://localhost:3000` locally) |
| `PORT` | Port this server listens on |
| `BASE_URL` | Public base URL of this API (used in generated links) |
| `POSTGRES_HOST` / `POSTGRES_PORT` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Postgres connection |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | Redis connection (availability cache) |
| `REDIS_TTL` | Seconds the availability cache is kept before recomputing from Postgres |
| `PAYMENT_FORCE_FAILURE` | Set `true` to force every simulated payment to decline, for testing the failure path |

## 2. Install, seed, run

```bash
npm install
npm run seed        # creates the event + ticket tiers + individual ticket rows (no users — those are created at purchase time)
npm run start:dev   # http://localhost:8000, restarts on file changes
```

Other run modes:

```bash
npm run start        # single run, no watch
npm run start:prod   # run compiled dist/main.js (run `npm run build` first)
```

> A fresh local database gets its schema from TypeORM `synchronize` under `NODE_ENV=development` — no `migration:run` is needed to get started. If you change entities, generate a real migration instead of relying on sync:
>
> ```bash
> npm run migration:generate -- src/core/database/migrations/<Name>
> npm run migration:run
> ```

## 3. Run tests

```bash
npm test            # unit tests (jest)
npm run test:cov    # unit tests with coverage
npm run test:e2e    # e2e tests (test/jest-e2e.json) — needs Postgres/Redis running
```

The concurrency/double-booking guarantees described in the [root README](../README.md#r1--preventing-double-booking-consistency--concurrency) are exercised by tests that fire genuinely parallel requests against a real Postgres instance rather than a mocked repository.

## Project layout

- `src/modules/*` — one module per domain resource (`booking`, `ticket`, `ticket-tier`, `user`, `event`, `booking-item`, `sweeper`)
- `src/core/database` — TypeORM data source, entities index, migrations, seed script
- `src/infra/redis` — Redis client/module used for the availability cache
- `src/modules/sweeper` — cron job that reclaims expired ticket holds and cancels abandoned bookings  
  
Architecture overview
  - **Inventory** is modeled as individual `Ticket` rows (status `AVAILABLE | HELD | BOOKED`) pre-generated per tier, so one concurrency mechanism covers VIP, Front Row, and GA alike. `BookingItem` records per-tier quantity.
  - **Booking** runs in a **single transaction**: upsert customer by email → idempotency check → reserve tickets (`FOR UPDATE SKIP LOCKED`) → create booking → simulate payment → version-guarded confirm. A rollback leaves nothing persisted.
  - **Stack:** NestJS v11, TypeORM, Postgres (transactional store), Redis (availability cache). Frontend: Next.js 16 App Router, React 19, Tailwind v4.
