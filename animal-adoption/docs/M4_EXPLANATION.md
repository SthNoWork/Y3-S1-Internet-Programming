# Milestone 4 – Feature Complete, Tests & Documentation

## 1. M4 Requirements Checklist

- [x] **Every MVP user story works end to end** (`HomeView`, `SearchView`, `MapView`, `AccountView`, `ManageView`, `LogInView`, `SignUpView` connected to NestJS + PostgreSQL).
- [x] **Stretch feature implemented** — Server-side search, multi-select species/category filtering, location/shelter filtering, sorting, and pagination (`10` per page) returning `{ items, total, page, pageSize }`:
  - API query DTO: `api/src/animals/dto/list-animals.query.ts`, `api/src/accounts/dto/list-accounts.query.ts`
  - API services: `api/src/animals/animals.service.ts`, `api/src/accounts/accounts.service.ts`
  - Web service/store/view: `web/src/services/adoptionService.ts`, `web/src/stores/adoptionStore.ts`, `web/src/views/SearchView.vue`
- [x] **Unit tests for core services and frontend logic; e2e tests for main endpoints; all green:**
  - API unit tests (`npm test`): `env.validation.spec.ts`, `animals.service.spec.ts`, `accounts.service.spec.ts`, `auth.service.spec.ts`, `categories.service.spec.ts`, `http-exception.filter.spec.ts`, `app.controller.spec.ts`
  - API HTTP e2e tests (`npm run test:e2e`): `api/test/app.e2e-spec.ts` (Supertest covering Swagger, auth, role/ownership guards, CRUD, pagination, filtering, and error shape)
  - Web unit tests (`npx vitest run`): `web/src/__tests__/App.spec.ts`
- [x] **Swagger documentation available** at `/docs` (and `/api/docs`) and linked from `README.md` and `docs/api.md`.
- [x] **Startup `.env` validation** via `@nestjs/config` in `api/src/config/env.validation.ts`.
- [x] **Consistent error format** via `AllExceptionsFilter` (`{ statusCode, message[], error }`).
- [x] **Explain: Pick one test. What bug would it catch?** (see Section 4).

---

## 2. Stretch Feature Deep Dive (Server-Side Search, Filter & Pagination)

- **DTO Validation (`ListAnimalsQuery`):**
  - Query parameters always arrive as strings, so `page`, `pageSize`, `speciesId`, `categoryId`, and `accountId` use `@Type(() => Number)` before `@IsInt()`.
  - `sort` is whitelisted with `@IsIn(['id', 'name', 'birthDate'])` so clients cannot sort by internal columns like `password` (`400 Bad Request`).
  - `pageSize` is capped at `@Max(50)` (default `10`) to prevent oversized database reads.
- **Snapshot Consistency (`$transaction`):**
  - `AnimalsService.findAll` and `AccountsService.findAll` run `findMany` and `count` inside one `prisma.$transaction([...])`, guaranteeing `items` and `total` match the same database snapshot.
- **Deterministic Ordering:**
  - Default order is newest first (`[{ id: 'desc' }]`). When sorting by `name` or `birthDate`, `{ id: 'asc' }` is appended as a tie-breaker so rows never jump between pages.
- **Frontend UX (`SearchView.vue` & `adoptionStore.ts`):**
  - Text inputs (`q`, `location`) are debounced by `250 ms` to avoid flooding the API on every keystroke.
  - Filters and page number sync with the URL query string (keeping `/search` clean when all values are defaults).
  - `latestSearchRequest` in `useAdoptionStore.fetchAnimalsPage` discards slower out-of-order responses so stale results never overwrite newer searches.

---

## 3. Startup `.env` Validation & Unified Error Format

- **`validateEnv` (`api/src/config/env.validation.ts`):** Registered globally in `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv })`. Refuses to boot if `DATABASE_URL` is missing, `JWT_SECRET` is shorter than 12 characters, or `PORT` is outside `1..65535`.
- **`AllExceptionsFilter` (`api/src/common/filters/http-exception.filter.ts`):** Maps HTTP exceptions and Prisma errors (`P2002` → `409 Conflict`, `P2003` → `400 Bad Request`, `P2025` → `404 Not Found`) into `{ statusCode, message[], error }`.

---

## 4. Oral Defence — "Pick one test. What bug would it catch?"

### Option 1 (Backend Security / Ownership — Best Pick)
- **Test:** `POST / PATCH / DELETE /animals enforces authentication, ownership, and admin override` in `api/test/app.e2e-spec.ts`.
- **What bug it catches:** Two critical security bugs:
  1. **Impersonation on create:** A client sends a spoofed `accountId: 2` while logged in as user `1`. The test asserts `created.body.accountId === 1`, catching any bug where the API trusts the request body instead of the verified JWT user ID.
  2. **Broken access control (IDOR):** User `2` tries to `PATCH` or `DELETE` user `1`'s animal. The test asserts `403 Forbidden`, catching any regression where the ownership check (`animal.accountId !== user.id && user.role !== 'ADMIN'`) is removed or bypassed.

### Option 2 (Frontend Async Race Condition)
- **Test:** `ignores stale out-of-order search responses` in `web/src/__tests__/App.spec.ts`.
- **What bug it catches:** A race condition when typing quickly in `/search`: if the older request (`?q=b`) finishes *after* the newer request (`?q=bella`), it would overwrite the screen with stale results (`total: 99`, `items: []`). The `latestSearchRequest` guard ensures only the newest request updates `searchPage`.
