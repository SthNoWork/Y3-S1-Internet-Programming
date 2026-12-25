# Week 11 & Week 12 Study Guide

A quick reference for reviewing **pagination, file uploads, error consistency, OpenAPI docs, WebSockets, Server-Sent Events, background workers, retries, and scheduled jobs**.

---

## Week 11 — Pages, Pictures, Errors & API Docs

### 1. Server-Side Pagination, Sorting & Filtering
- **Goal:** Never return an unbounded table from `GET /events`.
- **Standard response shape:** `{ items, total, page, pageSize }`.
- **Query DTO (`list-events.query.ts`):**
  - Query parameters always arrive as **strings** (`?page=2`), so use `@Type(() => Number)` before `@IsInt()`, `@Min()`, `@Max()`.
  - Always whitelist `sort` with `@IsIn(SORT_FIELDS)` so clients cannot pass arbitrary columns like `sort=passwordHash`.
- **Service (`events.service.ts`):**
  - `skip = (page - 1) * pageSize`, `take = pageSize`.
  - Add a **tie-breaker** `{ id: 'asc' }` in `orderBy` so rows with equal timestamps/titles never jump between pages.
  - Wrap `findMany` + `count` inside `prisma.$transaction([...])` so `items` and `total` come from the same snapshot.
- **Vue Client (`events.ts`):**
  - Use `URLSearchParams` and skip `undefined` / `""` values.
  - **Debounce (300 ms)** search input to avoid flooding the API.
  - Track a `latest` request ID in the store so slow older responses never overwrite newer ones.

### 2. File Uploads (Images)
- **Controller (`events.controller.ts`):**
  - `FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } })` enforces size/count limits (`413` if too large).
  - `ParseFilePipeBuilder().addFileTypeValidator({ fileType: /^image\/(png|jpeg|webp)$/ })` checks **magic bytes** (first bytes of the file buffer), **not** the file name or `Content-Type` header (both can be faked).
  - Never save files using the client's original filename (prevents path traversal and collisions).
- **Vue Client (`events.ts` & `http.ts`):**
  - Put the `File` in a `FormData` object under field name `"image"`.
  - **Critical:** Do **not** set `Content-Type: application/json` when `body instanceof FormData`; the browser automatically sets `multipart/form-data; boundary=...`.

### 3. Consistent Error Format (Prisma Exception Filter)
- Map known Prisma codes in `prisma-exception.filter.ts` so every error returns `{ statusCode, message, error }`:
  - `P2002` (unique constraint violation) → `409 Conflict`
  - `P2025` (record not found) → `404 Not Found`
  - `P2003` (foreign key constraint) → `409 Conflict`
  - Unknown codes → fall through to `500 Internal Server Error`.

### 4. API Documentation (Swagger / OpenAPI)
- Configure in `setup.ts` with `DocumentBuilder` (`setTitle`, `setVersion`, `addBearerAuth()`) and `SwaggerModule.setup('docs', app, document)`.
- Add `@ApiConsumes('multipart/form-data')` and `@ApiBody(...)` on upload routes so Swagger UI shows a file picker.

### 5. Security Reminders
- Validate `.env` at startup (`@nestjs/config`) so misconfigured secrets fail fast.
- Request logger logs method, path, status, and duration — **never** request bodies or the `Authorization` header.

---

## Week 12 — WebSockets (`socket.io`) & Scheduled Reminders

### 1. Choosing a Live Update Technique
| Technique | Direction | Best For |
| --- | --- | --- |
| **Polling** | Client → Server on timer | Simple, infrequent updates (e.g., every 30 s) |
| **SSE (`EventSource`)** | Server → Client only | Live feeds, progress bars, notifications |
| **WebSockets (`socket.io`)** | Two-way (full duplex) | Chat, collaboration, live interactive apps |

### 2. Design Rule: HTTP Mutates, Socket Announces
- Keep all creates/updates/deletes on HTTP routes to reuse Guards, Pipes, Exception Filters, CORS, and status codes.
- Emit socket messages **only after** the database transaction commits — never inside `$transaction` (otherwise a rollback leaves browsers showing fake data).

### 3. Auth & Rooms (`realtime.gateway.ts`)
- In `handleConnection(client)`: read `client.handshake.auth.token`.
  - If valid JWT: `await client.join('user:' + payload.sub)`.
  - If missing/invalid: allow anonymous connection (log warning).
- Broadcast public data to all: `this.server.emit('seats', message)`.
- Send private data to one user across all their tabs/devices: `this.server.to('user:' + userId).emit('notification', notification)`.
- **Scaling note:** Multiple API instances need a shared pub/sub adapter (e.g., Redis adapter) so room emits cross servers.

### 4. Background Job (`reminders.service.ts`)
- Decorate with `@Cron(CronExpression.EVERY_HOUR)`.
- Query events with `startsAt` in `(now + 23h, now + 24h]` so each event falls in exactly one hourly window.
- Pass `now = new Date()` as a parameter for **testability** (unit tests pass a fixed date instead of mocking the clock).
- Limitation of in-process `@Cron`: if the server is down at 11:00, that window is missed. Production apps use a persistent job queue (e.g., BullMQ + Redis).

### 5. Vue Client (`realtime.ts`)
- Watch `auth.token` so logging in/out reconnects the socket with (or without) the token.
- Listen for `"seats"` → `events.applySeats(message)` and `"notification"` → `notifications.push(message)`.

---

## Week 12 Extra — Print Queue (Async Workers, Retries & SSE)

### 1. Answer Fast, Work Later (`202 Accepted`)
- Long work (printing 20 pages) does not belong inside an HTTP request.
- `POST /jobs`:
  1. Add job to queue (`status: 'queued'`).
  2. Save a snapshot copy `{ ...job }` **before** waking the worker.
  3. Set `Location: /jobs/<id>` header.
  4. Return `202 Accepted` with the snapshot.
  5. Call `this.worker.wake()` (which calls `void this.drain()` without awaiting).
- `drain()` guards concurrency with `this.busy` and resets it in `finally` so errors never permanently wedge the worker.

### 2. Retries with Exponential Backoff (`print-worker.ts`)
- Loop `attempt = 1 .. maxAttempts`, updating `attempts: attempt`.
- Resume from `job.printed + 1` so already-printed pages are never reprinted.
- On error:
  - If last attempt → `status: 'failed'`, `error`, `finishedAt`, and `logger.warn(...)`.
  - Otherwise → `status: 'retrying'`, `error`, then `await sleep(retryMs * 2 ** (attempt - 1))` (e.g., 1 s, 2 s, 4 s).
- Injecting `sleep` makes unit tests instant and deterministic.

### 3. Server-Sent Events (`@Sse('stream')`)
- `JobEvents.stream()` maps `Subject<JobMessage>` values into Nest `MessageEvent` (`{ type, data }`).
- **Route order matters:** declare `@Sse('stream')` **before** `@Get(':id')` in `JobsController`, otherwise `"stream"` is parsed as an `:id` and fails `ParseIntPipe` with `400`.
- **Client (`live.ts`):**
  - Open `EventSource` **first**, then call `jobs.load()` inside the `"open"` listener so no updates are missed in the gap.
  - Store compares `version` and keeps the newest copy so an older `GET /jobs` snapshot never overwrites a newer SSE update.
  - On `"error"`, show `"reconnecting"` — `EventSource` reconnects automatically.

### 4. Scheduled Cleanup (`cleanup.service.ts`)
- Decorate with `@Cron(CronExpression.EVERY_MINUTE)`.
- Remove jobs in `FINISHED` (`done` or `failed`) where `finishedAt <= now - keepFinishedMinutes * MINUTE`.
- `store.remove()` broadcasts `event: removed` over SSE so open browsers drop expired jobs automatically.

### 5. Cancel Queued Job (`DELETE /jobs/:id`)
- `404` if job does not exist.
- `409 Conflict` if job is `printing`, `retrying`, `done`, or `failed`.
- `204 No Content` and `store.remove(id)` if still `queued`.
