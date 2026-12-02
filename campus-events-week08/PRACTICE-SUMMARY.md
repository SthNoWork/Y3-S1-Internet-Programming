# Week 8 Practice — Summary of Changes

All implemented code blocks are wrapped with `// ====== <Task> ======` and `// ====== end <Task> ======` so you can easily jump to each solution.

## Database Setup (Option B) and Part A — DONE
- **Started container:** `campus-events-api-week07-db-1` on port `5433` (avoids conflict with `pawfinder-postgres` on port `5432`); `.env` / `.env.test` ports changed to `5433`.
- **Fixed:** the two `DELETE` lines had been pasted into the `init` migration; removed them from there.
- **Reset:** `npx prisma migrate reset --force` (the Week 7 DB history conflicted with the Week 8 `init` migration).
- **Part A:** `npx prisma migrate dev --create-only --name add_users`, then added `DELETE FROM "Booking"; DELETE FROM "Event";` above `-- CreateEnum` in `api/prisma/migrations/20261202021905_add_users/migration.sql`, then `npx prisma migrate dev` and `npx prisma db seed` (3 users, 6 events).

---

## Part B — Register, Log In, and Verify JWT (`api/`)

| Task | File & Lines | What was done |
| --- | --- | --- |
| **B1: register** | `api/src/auth/auth.service.ts` (lines 34–43) | Lower-cased `dto.email`, checked for existing user (`409 ConflictException`), hashed `dto.password` with `argon2.hash`, saved user in Prisma, and returned `toPublicUser(user)` (omitting `passwordHash`). |
| **B2: login** | `api/src/auth/auth.service.ts` (lines 52–65) | Looked up user by lower-cased email, verified password with `argon2.verify`, threw the same `401 UnauthorizedException('Invalid email or password')` for either failure, signed `{ sub, email, role }` via `jwt.signAsync`, and returned `{ accessToken, user }`. |
| **B3: jwt-auth guard** | `api/src/auth/jwt-auth.guard.ts` (lines 25–39) | Split `Authorization` header expecting `Bearer <token>` (`401` if missing/malformed), verified signature & expiry with `jwt.verifyAsync<JwtPayload>` (`401` if invalid), attached `{ id, email, role }` to `request.user`, and returned `true`. |

---

## Part C — Roles and Ownership Checks (`api/`)

| Task | File & Lines | What was done |
| --- | --- | --- |
| **C1: roles guard** | `api/src/auth/roles.ts` (lines 25–31) | Read `request.user` set by `JwtAuthGuard`; threw `403 ForbiddenException('You are not allowed to do this')` if missing or if `request.user.role` is not in `@Roles(...)`; otherwise returned `true`. |
| **C2: protect event writes** | `api/src/events/events.controller.ts` (lines 42–71) | Removed placeholder `void [...]` and added `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(['ORGANISER'])` to `POST /events`, `PATCH /events/:id`, and `DELETE /events/:id`. Left `GET` routes public. |
| **C3: event ownership** | `api/src/events/events.service.ts` (lines 66–72) | In `findOwned` (after `findOne` throws `404` if missing), checked `event.organiserId !== user.id` and threw `403 ForbiddenException('Only the organiser of this event can change it')`. |
| **C4: booking ownership** | `api/src/bookings/bookings.service.ts` (lines 53–57) | In `remove` (after `404` check), checked `booking.userId !== user.id` and threw `403 ForbiddenException('You can only cancel your own booking')`. |

---

## Part D — Vue Frontend Auth (`web/`)

| Task | File & Lines | What was done |
| --- | --- | --- |
| **D1: auth header** | `web/src/api/http.ts` (lines 41–43) | Conditionally spread `Authorization: Bearer <token>` into fetch headers whenever `token` is non-null. |
| **D2: auth store** | `web/src/stores/auth.ts` (lines 26–32, 41–46) | Implemented `login` (`authApi.login`, `setToken(res.accessToken)`, `user.value = res.user`) and `logout` (`setToken(null)`, `user.value = null`). |
| **D3: route guard** | `web/src/router/index.ts` (lines 29–33) | In `router.beforeEach`, redirected logged-out users visiting routes with `meta.requiresAuth` to `{ name: "login", query: { redirect: to.fullPath } }`. |

---

## Verification Status
- `api`: `npm run build` passed; `npm run test:e2e` passed 19/19.
- `web`: `npm install`, `npm run build`, and `npm test` (41/41 tests) passed.
  - Note: On Node v26, run `$env:NODE_OPTIONS="--no-experimental-webstorage"; npm test` (or switch to Node 24 LTS) so Node's experimental `localStorage` does not shadow jsdom.
