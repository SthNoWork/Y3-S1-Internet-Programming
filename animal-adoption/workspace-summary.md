# Workspace Summary

## Stack & Commands

- Runtime: Node.js (>=22.18.0 || >=24.12.0), TypeScript 6.0 (strict mode), PostgreSQL 16 (Docker)
- Frontend (`web/`): Vue 3.5 (`<script setup>`), Vite 8, Vue Router 5, Pinia 4, Leaflet 1.9, Vitest 4, Playwright
- Backend (`api/`): NestJS 12, Prisma 6.19.3, `@nestjs/config`, `@nestjs/jwt`, `bcryptjs`, `class-validator`, `@nestjs/swagger`, Vitest 4, Supertest
- Orchestration: `.\start-dev.ps1` (all), `.\start-db.ps1`, `.\start-api.ps1` (`api\start.ps1`), `.\start-web.ps1` (`web\start.ps1`)
- Web (`web/`): `npm run dev` | `npm run build` | `npm run type-check` | `npm run lint` | `npx vitest run` | `npm run test:e2e`
- API (`api/`): `npm run start:dev` | `npm run build` | `npm run lint` | `npm test` | `npm run test:e2e` | `npx prisma migrate dev` | `npx prisma db seed`

## Architecture & Boundaries

- `web/` - Vue 3 SPA (`src/components/`, `src/views/`, `src/router/`, `src/stores/`, `src/services/`, `src/types/`, `src/utils/`, `src/__tests__/`, `e2e/`)
- `api/` - NestJS REST API (`src/config/`, `src/auth/`, `src/prisma/`, `src/accounts/`, `src/animals/`, `src/categories/`, `src/species/`, `src/common/`, `prisma/`, `test/`)
- `docs/` - API contract (`api.md`), ERD (`erd.md`), test plan (`TEST_PLAN.md`), milestone explanations (`M1_COMPELETION.MD`, `M2_EXPLANATION.md`, `M3_EXPLANATION.md`, `M4_EXPLANATION.md`)
- `MD/` - Course guidelines (`project_guidelines.md`) and milestone study guides (`M0/`, `M1/`, `M2/`, `M3/`)
- `.agents/` - Workspace skill allow-list (`skills.json`)

## File Map

- `README.md` - Setup steps, env vars, test accounts, Swagger links (`/docs`, `/api/docs`), and test commands
- `docker-compose.yml` - PostgreSQL 16 service (`pawfinder-postgres`, healthcheck)
- `.env.example` - Sectioned env template for root `.env`, `api/.env`, and `web/.env`
- `api/src/common/page.ts` - Shared `Page<T>` response shape (`{ items, total, page, pageSize }`)
- `api/src/config/env.validation.ts` - Startup `.env` validation (`PORT`, `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`)
- `api/src/setup.ts` - Shared `configureApp(app)`: CORS, `ValidationPipe`, `AllExceptionsFilter`, Swagger (`/docs` and `/api/docs`)
- `api/src/main.ts` - Entrypoint calling `configureApp(app)` and listening on `PORT`
- `api/src/app.module.ts` - Registers `ConfigModule.forRoot({ isGlobal: true, validate })` + feature modules
- `api/src/animals/dto/list-animals.query.ts` - Query DTO (`q`, `location`, `speciesId`/`speciesIds`, `categoryId`/`categoryIds`, `matchAllCategories`, `accountId`, `status`, `sort`, `order`, `page`, `pageSize`)
- `api/src/animals/animals.service.ts` - Animal CRUD + transactional server-side search/filter/sort/pagination
- `api/src/accounts/dto/list-accounts.query.ts` - Query DTO (`q`, `page`, `pageSize`)
- `api/src/accounts/accounts.service.ts` - Shelter CRUD (`ACCOUNT_PUBLIC_SELECT` omits `password`) + transactional pagination
- `api/src/common/filters/http-exception.filter.ts` - `AllExceptionsFilter` normalizing HTTP + Prisma (`P2002`/`P2003`/`P2025`) errors to `{ statusCode, message[], error }`
- `api/test/app.e2e-spec.ts` - Supertest HTTP E2E tests with in-memory `PrismaService` double
- `web/src/types/animal.ts` - `Animal`, `Page<T>`, `AnimalSortField`, `AnimalSearchQuery`
- `web/src/services/adoptionService.ts` - `fetch` API client with Bearer JWT, `toAnimalQueryParams`, `getAnimalsPage`, `getAccountsPage`, and safe token storage fallback
- `web/src/stores/adoptionStore.ts` - Pinia store with auth, CRUD, `searchPage`, and `fetchAnimalsPage` race guard
- `web/src/views/SearchView.vue` - Server-side search/filter/sort/URL-sync/10-per-page pagination view
- `web/src/__tests__/App.spec.ts` - Vitest unit tests (`formatAge`, `toAnimalQueryParams`, `getAnimalsPage`, `useAdoptionStore`)
- `web/e2e/full-stack.spec.ts` - Playwright full-stack E2E suite

## Symbol Index

- `validateEnv(config: Record<string, unknown>) -> EnvironmentVariables` (`api/src/config/env.validation.ts`)
- `configureApp(app: INestApplication) -> void` (`api/src/setup.ts`)
- `Page<T>` (`api/src/common/page.ts`, `web/src/types/animal.ts`) - `{ items: T[], total: number, page: number, pageSize: number }`
- `ListAnimalsQuery` (`api/src/animals/dto/list-animals.query.ts`) - Default `sort='id'`, `order='desc'`, `page=1`, `pageSize=10`
- `ListAccountsQuery` (`api/src/accounts/dto/list-accounts.query.ts`) - Default `page=1`, `pageSize=10`
- `toAnimalQueryParams(params?: AnimalSearchQuery) -> string` (`web/src/services/adoptionService.ts`)
- `useAdoptionStore` (`web/src/stores/adoptionStore.ts`) - Actions: `initAuth()`, `login()`, `register()`, `logout()`, `loadLookups()`, `fetchAnimalsPage()`, `loadAnimals()`, `loadAccounts()`, `loadAccount()`, `saveAnimal()`, `deleteAnimal()`, `updateProfile()`, `createCategory()`, `deleteCategory()`
- `AuthController`: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `AnimalsController`: `GET /animals` (`Page<Animal>`), `GET /animals/:id`, `POST /animals` (JWT), `PATCH /animals/:id` (owner/admin), `DELETE /animals/:id` (owner/admin)
- `AccountsController`: `GET /accounts` (`Page<Account>`), `GET /accounts/:id`, `POST /accounts` (admin), `PATCH /accounts/:id` (owner/admin), `DELETE /accounts/:id` (owner/admin)
- `CategoriesController`: `GET /categories`, `GET /categories/:id`, `POST /categories` (admin), `PATCH /categories/:id` (admin), `DELETE /categories/:id` (admin)
- `SpeciesController`: `GET /species`, `GET /species/:id`
