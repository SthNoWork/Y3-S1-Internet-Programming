# Workspace Summary

## Stack & Commands

- Runtime: Node.js (>=22.18.0 || >=24.12.0), TypeScript 6.0 (strict mode), PostgreSQL 16 (Docker)
- Frontend (`web/`): Vue 3.5 (`<script setup>`), Vite 8, Vue Router 5, Pinia 4, Leaflet 1.9
- Backend (`api/`): NestJS 12, Prisma 6.19.3, `@nestjs/jwt`, `bcryptjs`, `class-validator`, `@nestjs/swagger`, Vitest 4
- Orchestration: `.\start-dev.ps1` (all), `.\start-db.ps1`, `.\start-api.ps1` (`api\start.ps1`), `.\start-web.ps1` (`web\start.ps1`)
- Web (`web/`): `npm run dev` | `npm run build` | `npm run type-check` | `npm run lint` (`oxlint` + `eslint`) | `npm run format`
- API (`api/`): `npm run start:dev` | `npm run build` | `npm run lint` (`oxlint --type-aware`) | `npm test` (`vitest run`) | `npx prisma migrate dev` | `npx prisma db seed`

## Architecture & Boundaries

- `web/` - Vue 3 SPA (`src/components/`, `src/views/`, `src/router/`, `src/stores/`, `src/services/`, `src/types/`, `src/utils/`)
- `api/` - NestJS REST API (`src/auth/`, `src/prisma/`, `src/accounts/`, `src/animals/`, `src/categories/`, `src/species/`, `src/common/filters/`, `prisma/`)
- `docs/` - API contract (`api.md`), ERD (`erd.md`), milestone explanations (`M1_COMPELETION.MD`, `M2_EXPLANATION.md`, `M3_EXPLANATION.md`)
- `MD/` - Course guidelines (`project_guidelines.md`) and milestone study guides (`M0/`, `M1/`, `M2/`, `M3/`)
- `.agents/` - Workspace skill allow-list (`skills.json`)

## File Map

- `docker-compose.yml` - PostgreSQL 16 service (`pawfinder-postgres`, healthcheck) configured via root `.env`
- `.env.example` - Single sectioned env template for root `.env`, `api/.env`, and `web/.env`
- `SETUP.md` - Multi-machine setup, migration/seeding, and startup guide
- `start-dev.ps1` / `start-db.ps1` / `start-api.ps1` / `start-web.ps1` - PowerShell startup scripts with `.env` port/peer checks
- `web/src/main.ts` - Mounts Pinia and Vue Router to root `App.vue`
- `web/src/router/index.ts` - Routes (`/home`, `/search`, `/map`, `/account/:id?`, `/manage`, `/login`, `/signup`) + `beforeEach` auth guard
- `web/src/services/adoptionService.ts` - `fetch` API client with Bearer JWT (`localStorage` key `pawfinder_token`), response normalization, Appendix B error parsing
- `web/src/stores/adoptionStore.ts` - Pinia store (`animals`, `accounts`, `privateAccount`, `token`, `isAuthenticated`, `isAdmin`, `speciesById`, `categoryNamesById`, auth + CRUD actions)
- `web/src/components/NavHeader.vue` - Navigation bar with auth-aware links, `Admin` badge, and `Log Out`
- `web/src/components/AnimalCard.vue` - Pet card with `canManage` (`owner || isAdmin`) edit gating
- `web/src/components/ProfileCard.vue` - Shelter profile card with map deep-link
- `web/src/views/HomeView.vue` - Landing page with featured animals
- `web/src/views/SearchView.vue` - Search input + species/category multi-select filters
- `web/src/views/MapView.vue` - Leaflet shelter map with `?accountId` deep-link focus
- `web/src/views/AccountView.vue` - Shelter detail view (`/account/:id?`)
- `web/src/views/ManageView.vue` - Protected shelter/admin dashboard (profile editor, Leaflet picker, animal CRUD, admin tag manager)
- `web/src/views/LogInView.vue` / `SignUpView.vue` - Auth forms wired to `POST /auth/login` & `POST /auth/register`
- `api/prisma/schema.prisma` - `Role` enum (`USER`, `ADMIN`), `Account`, `Species`, `Animal`, `Category`
- `api/prisma/seed.ts` - Seeds 4 species, 8 categories, 6 `bcryptjs`-hashed accounts (incl. `ADMIN`), 10 animals, and resets `SERIAL` sequences
- `api/src/main.ts` - Loads `dotenv/config`, CORS (`FRONTEND_URL`), global `ValidationPipe`, `AllExceptionsFilter`, Swagger (`/api/docs` + Bearer auth)
- `api/src/app.module.ts` - Registers `PrismaModule`, `AuthModule`, `AccountsModule`, `AnimalsModule`, `CategoriesModule`, `SpeciesModule`
- `api/src/prisma/` - Global `PrismaModule` + `PrismaService` (`$connect`/`$disconnect` lifecycle)
- `api/src/auth/` - `AuthController`, `AuthService` (`bcryptjs` + JWT), `JwtAuthGuard`, `RolesGuard`, `@Roles`, `@CurrentUser`, DTOs
- `api/src/accounts/` - Shelter CRUD (`ACCOUNT_PUBLIC_SELECT` omits `password`; owner/admin checks)
- `api/src/animals/` - Animal CRUD + `?q`/`?speciesId`/`?status`/`?categoryId`/`?accountId` filters + owner/admin checks
- `api/src/categories/` - Category CRUD (`POST`/`PATCH`/`DELETE` admin-only)
- `api/src/species/` - Species read-only lookup (`GET /species`, `GET /species/:id`)
- `api/src/common/filters/http-exception.filter.ts` - `AllExceptionsFilter` normalizing HTTP + Prisma (`P2002`/`P2003`/`P2025`) errors to `{ statusCode, message[], error }`

## Symbol Index

- `Account` (`web/src/types/account.ts#L1-L15`) - `{ id, name, email, password?, role?, description?, profileImageUrl?, coverImageUrl?, phone?, notes?, latitude?, longitude?, banned }`
- `Animal` (`web/src/types/animal.ts#L1-L16`) - `{ id, accountId, name, birthDate, gender, speciesId, status, description, requirement, thumbnailUrl, imageUrls, categoryIds, isVaccinated, isNeutered }`
- `useAdoptionStore` (`web/src/stores/adoptionStore.ts`) - Actions: `initAuth()`, `login()`, `register()`, `logout()`, `loadLookups()`, `loadAnimals()`, `loadAccounts()`, `loadAccount()`, `saveAnimal()`, `deleteAnimal()`, `updateProfile()`, `createCategory()`, `deleteCategory()`
- `formatAge(birthDateStr?: string) -> string` (`web/src/utils/date.ts#L3-L27`) - Formats age into days, weeks, months, or years
- `AuthController`: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `AnimalsController`: `GET /animals`, `GET /animals/:id`, `POST /animals` (JWT), `PATCH /animals/:id` (owner/admin), `DELETE /animals/:id` (owner/admin)
- `AccountsController`: `GET /accounts`, `GET /accounts/:id`, `POST /accounts` (admin), `PATCH /accounts/:id` (owner/admin), `DELETE /accounts/:id` (owner/admin)
- `CategoriesController`: `GET /categories`, `GET /categories/:id`, `POST /categories` (admin), `PATCH /categories/:id` (admin), `DELETE /categories/:id` (admin)
- `SpeciesController`: `GET /species`, `GET /species/:id`
