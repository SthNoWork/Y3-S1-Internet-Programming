# Milestone 2 – Backend API: Completion & Design Explanation

## 1. Requirements Checklist

- [x] **API contract & ERD** – [`api.md`](api.md), [`erd.md`](erd.md)
- [x] **NestJS API, one module per resource** – `accounts`, `animals`, `categories`, `species` (+ global `prisma`), each with controller, service, DTOs
- [x] **Prisma schema, migration, seed; PostgreSQL in Docker** – `backend/prisma/`, `docker-compose.yml`
- [x] **CRUD for 3+ entities with server-side validation** – Accounts, Animals, Categories (full CRUD); Species (read lookup); DTOs + global `ValidationPipe`
- [x] **Correct status codes & consistent error JSON** – `200/201/204/400/404/409`; global `AllExceptionsFilter`
- [x] **Explain: why this relation?** – see section 2
- [x] Swagger at `/api/docs`, CORS limited to the Vite origin, secrets only in `.env`

## 2. Explain: Why these relations?

### Account 1–N Animal
A shelter (account) posts many animals, but each animal is the responsibility of exactly one shelter. A single owner keeps contact info and adoption decisions unambiguous. Implemented as a real foreign key `Animal.accountId` with `onDelete: Cascade` (removing a shelter removes its listings).

### Species 1–N Animal
Every animal is exactly one species (Dog, Cat, ...), while a species covers many animals. A separate table avoids typo-duplicates (`"dog"` vs `"Dog"`) and feeds the dropdown/filter.

### Animal N–N Category
Tags like `Active` or `Good with Kids` are open-ended: one animal has several, and one tag describes many animals. A 1–N link would force an animal into a single tag or duplicate tag strings. Prisma's implicit many-to-many creates the join table `_AnimalToCategory`, so filtering by tag (`categories: { some: { id } }`) needs no duplicated data.

## 3. How to run & verify

```powershell
docker compose up -d
cd backend
npx prisma migrate dev
npx prisma db seed
npm run start:dev      # http://localhost:3000/api/docs
npm run build; npm run lint; npm test
```

## 4. Security notes

- `password` is never returned: services use an explicit `select` allow-list (`ACCOUNT_PUBLIC_SELECT`). Hashing arrives in M3.
- Prisma parameterises every query → no SQL injection (no raw SQL with user input).
- `ValidationPipe({ whitelist, forbidNonWhitelisted })` rejects unexpected fields.
- Unknown errors return a generic `500`, never stack traces.
- `.env` is git-ignored; `.env.example` holds placeholders only.
