# Week 9 — Explain It

1. **Why does Prisma's `contains` stop SQL injection, when the hand-written query did not? What does the database receive in each case?**
   With a hand-written `$queryRawUnsafe` string, user input is concatenated directly into the SQL text, so the database parses quotes, parentheses, and semicolons as SQL syntax. With Prisma's `contains` (and `mode: 'insensitive'`), Prisma sends a parameterized query (using a placeholder such as `$1`) and passes the search string separately as a bound parameter value. Because the SQL structure and parameter data are sent separately, PostgreSQL always treats the input as literal text and never executes it as SQL.

2. **The API has a `ValidationPipe` with `whitelist: true`. Why did it not stop the `role` field, and what change made it stop it?**
   `whitelist: true` only removes properties not declared on the DTO, so if `role` was on `RegisterDto` it was allowed through, and even without it on the DTO, `whitelist: true` alone only strips unknown fields silently instead of rejecting the request with `400`. Removing `role` from `RegisterDto` (so `AuthService.register` always uses the default `STUDENT` role) and enabling `forbidNonWhitelisted: true` in `ValidationPipe` (`api/src/setup.ts`) causes NestJS to reject any request containing `role` with `400 Bad Request`.

3. **Our API takes the token from the `Authorization` header, not from a cookie. Why does that protect us from CSRF? What would we need if we moved the token to a cookie?**
   Browsers automatically attach cookies on cross-site requests, whereas they never automatically send an `Authorization: Bearer ...` header, and a third-party origin cannot read our token or attach custom headers without explicit CORS permission. If we moved the token into a cookie, we would need `SameSite=Lax` or `SameSite=Strict` (along with `HttpOnly` and `Secure`) and a CSRF token check on state-changing endpoints.

4. **The CORS test still gets a `200` from the evil origin. So what does CORS protect, and what does it not protect?**
   CORS is enforced by the browser: when `Access-Control-Allow-Origin` does not match `https://evil.example` (and is not `*`), the browser prevents JavaScript on that evil page from reading the API response. CORS does not stop the server from processing the request, and it does not protect against non-browser clients like `curl`, scripts, or Postman, which ignore CORS headers.

5. **Behind Nginx on the VPS every request comes from `127.0.0.1`. What happens to the rate limit, and how do you fix it?**
   Because NestJS sees `127.0.0.1` as the client IP for every request, all users share a single rate-limit counter, meaning one user's requests can trigger `429 Too Many Requests` for everyone else. To fix it, have Nginx pass the real client IP in `X-Forwarded-For` (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`) and configure `trust proxy` in the NestJS Express app (`app.getHttpAdapter().getInstance().set('trust proxy', 1)`) so `@nestjs/throttler` keys limits on the real client IP.
