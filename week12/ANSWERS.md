# Week 12 Practice — Explain It Answers

## 1. Compare polling, Server-Sent Events and WebSockets for the live seat count. Which would you pick if you could not install `socket.io`, and why?
- **Polling** repeatedly asks the server on a timer: simplest, but wastes requests and adds delay.
- **Server-Sent Events (SSE)** keep one HTTP response open for server-to-client push with automatic reconnect.
- **WebSockets** provide full-duplex (two-way) messaging over one persistent connection.

If `socket.io` were unavailable, **Server-Sent Events** would be the best choice because live seat counts are strictly one-way (server → browser), SSE works over standard HTTP with `EventSource`, and browsers reconnect automatically.

## 2. Data is still changed only with HTTP requests. The socket only announces changes. Give two reasons for this design.
1. **Reuse HTTP guarantees and middleware:** authentication guards, DTO validation pipes, exception filters, CORS, rate limiting, and proper status codes (`400`/`401`/`403`/`409`) already work cleanly on HTTP routes without duplicating them over socket events.
2. **Single source of truth & simpler debugging:** every mutation follows the same request/response contract, can be tested easily with `supertest`/`curl`, and only broadcasts *after* the database transaction commits.

## 3. A forged token connects as anonymous. Which messages does it get, and which can it never get?
It receives **public broadcast messages** sent with `server.emit('seats', ...)`. It can **never** receive **private user notifications** sent with `server.to('user:<id>').emit('notification', ...)`, because `verifyAsync` throws and the client never joins any `user:<id>` room.

## 4. The API runs on two servers behind a load balancer. Dara's booking is handled by server 1, and the organiser's socket is connected to server 2. What goes wrong, and what is the usual fix?
By default, `socket.io` keeps rooms and connected sockets in each server's own memory. Server 1 emits the event only to sockets connected to server 1, so the organiser on server 2 never receives the update. The usual fix is a shared pub/sub adapter (such as `@socket.io/redis-adapter` backed by Redis) so emits fan out across all API instances.

## 5. The server restarts at 10:59 and the 11:00 reminder job never runs. What happens to the reminders? How would a job queue help?
Because `@Cron` runs in-process on a clock, any events in the missed 11:00 one-hour window (starting between 10:00 and 11:00 the next day) never get reminded—by 12:00 they have fallen out of the `(23h, 24h]` window. A persistent **job queue** (e.g., BullMQ with Redis) stores scheduled jobs outside the API's memory, survives restarts, retries failures, and processes missed jobs when a worker comes back online.
