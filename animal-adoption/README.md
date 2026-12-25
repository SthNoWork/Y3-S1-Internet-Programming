# Paw Finder — Animal Adoption Platform

Full-stack animal adoption platform built with **Vue 3**, **Pinia**, **Leaflet**, **NestJS 12**, **Prisma**, and **PostgreSQL**. Visitors can browse, search, filter, and locate pets on an interactive shelter map without logging in. Shelters manage their profile, coordinates, and listings; admins manage categories and moderate accounts.

## Features

- **Public Discovery:** Featured animals (`/home`), interactive Leaflet shelter map (`/map`), shelter profile pages (`/account/:id`).
- **M4 Stretch Feature — Server-Side Search, Filtering & Pagination (`/search`):**
  - Search by name, description, species, tag, or shelter.
  - Filter by multi-select species, multi-select categories (`Match All` / `Match Any`), shelter dropdown, and location/shelter text.
  - Sort by newest first (default), oldest first, name (A–Z), or youngest first.
  - Server-side pagination (`10` per page) returning `{ items, total, page, pageSize }`.
  - Debounced text inputs (`250 ms`), URL query sync, and stale-response cancellation in Pinia.
- **Auth, Roles & Ownership:** JWT Bearer auth (`bcryptjs` hashing), `USER` vs `ADMIN` roles, strict ownership checks (`401`/`403`).
- **Shelter / Admin Dashboard (`/manage`):** Profile editing with Leaflet coordinate picker, animal CRUD, and admin tag management.
- **Reliability & API Docs:** Startup `.env` validation (`@nestjs/config`), unified `{ statusCode, message[], error }` error format, and OpenAPI/Swagger UI.

## API Documentation

- **Swagger UI:** [`http://localhost:3000/docs`](http://localhost:3000/docs) *(also mounted at [`/api/docs`](http://localhost:3000/api/docs))*
- **OpenAPI JSON:** `http://localhost:3000/docs-json`
- **API Contract:** [`docs/api.md`](docs/api.md)

## Quick Start

1. **Copy environment variables** from [`.env.example`](.env.example) into:
   - `./.env` (Section 1: Docker / PostgreSQL)
   - `./api/.env` (Section 2: NestJS API)
   - `./web/.env` (Section 3: Vue frontend)
2. **Start PostgreSQL:**
   ```powershell
   docker compose up -d
   ```
3. **Install dependencies, migrate, and seed:**
   ```powershell
   cd api
   npm install
   npx prisma migrate dev
   npx prisma db seed

   cd ../web
   npm install
   ```
4. **Run the full stack:**
   ```powershell
   cd ..
   .\start-dev.ps1
   ```
   - Frontend: `http://localhost:5173`
   - API: `http://localhost:3000`
   - Swagger: `http://localhost:3000/docs`

## Environment Variables

See [`.env.example`](.env.example) for the complete template. Do not commit `.env` files.

| Scope | Variable | Description |
| :--- | :--- | :--- |
| Root (`.env`) | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `API_URL` | PostgreSQL container config |
| API (`api/.env`) | `PORT`, `NODE_ENV`, `DATABASE_URL`, `FRONTEND_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` | Validated at startup (`api/src/config/env.validation.ts`; `JWT_SECRET` min 12 chars) |
| Web (`web/.env`) | `VITE_PORT`, `VITE_API_URL` | Vite dev port and API base URL |

## Seeded Test Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Shelter (`USER`)** | `contact@happypaws.org` | `password123` |
| **Admin (`ADMIN`)** | `admin@pawfinder.org` | `admin123` |

## Testing, Linting & Building

```powershell
# Backend (api/)
cd api
npm test          # Unit tests (Vitest)
npm run test:e2e  # HTTP E2E tests (Supertest + in-memory Prisma double)
npm run lint      # oxlint --type-aware
npm run build     # nest build

# Frontend (web/)
cd ../web
npx vitest run    # Unit tests (Vitest)
npm run lint      # oxlint + eslint
npm run build     # vue-tsc + vite build
npm run test:e2e  # Playwright full-stack E2E (requires running API + DB + web)
```

## Milestone Docs

- [`docs/api.md`](docs/api.md) — API contract & pagination parameters
- [`docs/erd.md`](docs/erd.md) — Entity-relationship diagram
- [`docs/M3_EXPLANATION.md`](docs/M3_EXPLANATION.md) — Auth, roles, ownership & security audit
- [`docs/M4_EXPLANATION.md`](docs/M4_EXPLANATION.md) — M4 checklist, pagination deep dive & oral defence notes
