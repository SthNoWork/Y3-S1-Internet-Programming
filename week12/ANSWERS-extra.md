# Week 12 Extra Practice (Print Queue) — Explain It Answers

## 1. `POST /jobs` answers `202 Accepted`, not `201 Created`. What does `202` promise, and what would go wrong if the request waited until the job was printed?
`202 Accepted` promises that the request was accepted and queued for processing, **not** that the work is finished yet. If the HTTP request waited for a 20-page print job (and retries), the user's UI would hang, server connections would stay tied up, and reverse proxies/browsers could time out (e.g., after 60 s) even though printing is still running.

## 2. `live.ts` loads the list in the `open` listener, after the stream is connected. What could the page miss if it loaded the list first and opened the stream after? Why does the store compare `version` before it replaces a job?
If the page loaded the list first and opened the stream second, any job change occurring in the gap between those two steps would be **missed** (not in the list, and not sent on the stream yet). Opening the stream first guarantees updates are buffered/received during the initial `GET /jobs` fetch; comparing `version` ensures a stale snapshot from `GET /jobs` never overwrites a newer update that already arrived over SSE.

## 3. This app uses Server-Sent Events, the main practice used `socket.io`. Why are SSE enough here? Give one feature that would make you switch to WebSockets.
In the Print Queue, communication over the live channel is strictly **one-way** (server → browser progress updates), while actions like creating or cancelling jobs use normal HTTP requests (`POST`/`DELETE`). SSE handles one-way streaming over plain HTTP with built-in reconnection. A feature requiring frequent **two-way** low-latency messages over the same socket (such as live chat, collaborative editing, or real-time cursor sharing) would warrant WebSockets.

## 4. Why wait longer after each failure (exponential backoff) instead of retrying at once? Think of a mail server that is down and 200 jobs that all retry together.
Retrying immediately hammers an already overloaded or recovering service—if 200 jobs all retry at once (a "thundering herd"), they can keep a struggling mail server down or exhaust its connections. Exponential backoff (`1s, 2s, 4s, ...`) spaces out attempts so the external system has breathing room to recover while still recovering quickly from brief glitches.

## 5. The API restarts while 3 jobs are waiting. What happens to them? What would a real job queue (for example BullMQ with Redis, lecture slide 22) change?
Because this app keeps jobs in **in-memory** storage, restarting the API wipes all 3 waiting jobs permanently—they are lost and never printed. A real job queue such as **BullMQ backed by Redis** persists jobs outside the API process, survives restarts, supports multiple workers safely (preventing duplicate execution), and provides built-in retries, backoff, and scheduling.
