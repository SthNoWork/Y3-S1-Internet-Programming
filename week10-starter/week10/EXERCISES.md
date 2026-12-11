# Week 10 Exercises — File & Line Reference

## Part A: API Unit Tests (Fake `PrismaService`)

| Exercise | Description | File & Lines |
| --- | --- | --- |
| **A1** | `BookingsService.create` — 409 seats left, never negative, `P2002` -> 409, rethrow other DB errors | [`bookings.service.spec.ts#L62-L114`](../api/src/bookings/bookings.service.spec.ts#L62-L114) |
| **A2** | `BookingsService.findOne` & `remove` — own booking, 403/404, transactional delete + seat decrement | [`bookings.service.spec.ts#L116-L157`](../api/src/bookings/bookings.service.spec.ts#L116-L157) |
| **A3** | `EventsService` — `findAll` search/trim, `create` organiser, `update`/`remove` owner vs 403 vs 404 | [`events.service.spec.ts#L30-L114`](../api/src/events/events.service.spec.ts#L30-L114) |
| **A4** | `AuthService` — `register` (lowercase + argon2, 409), `login` (`sub` token, uniform 401), `me` (no hash, 401) | [`auth.service.spec.ts#L33-L128`](../api/src/auth/auth.service.spec.ts#L33-L128) |
| **A5** | `RolesGuard` — student 403 on `@Roles(['ORGANISER'])`, open route allows any logged-in user | [`roles.spec.ts#L37-L48`](../api/src/auth/roles.spec.ts#L37-L48) |

### Individual Test Line Breakdown

- **A1 ([`bookings.service.spec.ts`](../api/src/bookings/bookings.service.spec.ts))**
  - `409 with the number of seats left when the update changed no row`: `L63-L73`
  - `never says a negative number of seats is left`: `L75-L84`
  - `turns the unique constraint error (P2002) into 409 "already booked"`: `L86-L101`
  - `lets other database errors through unchanged (they become a 500)`: `L103-L113`
- **A2 ([`bookings.service.spec.ts`](../api/src/bookings/bookings.service.spec.ts))**
  - `returns my own booking`: `L118-L123`
  - `403 for someone else’s booking, 404 for a missing one`: `L125-L135`
  - `remove deletes the booking and gives the seats back, in one transaction`: `L137-L156`
- **A3 ([`events.service.spec.ts`](../api/src/events/events.service.spec.ts))**
  - `search looks in the title and the location, ignoring case and spaces around it`: `L31-L45`
  - `an empty search is no search`: `L47-L55`
  - `create sets the organiser from the logged-in user`: `L58-L73`
  - `the owner may update`: `L76-L88`
  - `another organiser gets 403 and nothing is written`: `L90-L102`
  - `a missing event is 404 before any ownership check`: `L104-L113`
- **A4 ([`auth.service.spec.ts`](../api/src/auth/auth.service.spec.ts))**
  - `beforeAll` (`argon2.hash('student-pass')`): `L34-L37`
  - `register`: lowercase email + argon2 hash (`L40-L57`), 409 duplicate email (`L59-L70`)
  - `login`: signs token with `sub` & hides hash (`L74-L96`), uniform 401 (`L98-L110`)
  - `me`: hides hash (`L114-L121`), 401 on deleted user (`L123-L127`)
- **A5 ([`roles.spec.ts`](../api/src/auth/roles.spec.ts))**
  - `refuses a student with 403`: `L38-L42`
  - `a route without @Roles is open to every logged-in user`: `L44-L48`

## Part B: Vue Component Tests

| Exercise | Description | File & Lines |
| --- | --- | --- |
| **B1** | `EventDetailPage` — full event, booking submit + redirect, 409 error, 404 retry button | [`EventDetailPage.test.ts#L44-L100`](../web/tests/EventDetailPage.test.ts#L44-L100) |

- **B1 ([`EventDetailPage.test.ts`](../web/tests/EventDetailPage.test.ts))**
  - `a full event shows no form, even when logged in`: `L45-L52`
  - `booking sends only the seats, then shows My bookings`: `L54-L77`
  - `shows the API's message when the booking is refused (409), and stays on the page`: `L79-L93`
  - `a missing event shows the error with a retry button`: `L95-L100`

## Part C: Test-First (One Booking Per Student Per Event)

| Exercise | Description | File & Lines |
| --- | --- | --- |
| **C1** | Replace `@@index([userId])` with `@@unique([userId, eventId])` on `Booking` | [`schema.prisma#L66-L69`](../api/prisma/schema.prisma#L66-L69) |
| **C1 (SQL)** | Migration dropping `Booking_userId_idx` and adding `Booking_userId_eventId_key` | [`migration.sql#L1-L5`](../api/prisma/migrations/20261211135300_one_booking_per_event/migration.sql#L1-L5) |
| **C2** | Catch Prisma `P2002` in `BookingsService.create` -> `ConflictException('You already booked this event')` | [`bookings.service.ts#L28-L46`](../api/src/bookings/bookings.service.ts#L28-L46) |

## Explain It

| Deliverable | Description | File & Lines |
| --- | --- | --- |
| **Answers 1–5** | Five conceptual answers (2–4 sentences each) | [`ANSWERS.md#L1-L18`](./ANSWERS.md#L1-L18) |
