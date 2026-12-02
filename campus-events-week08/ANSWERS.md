# Week 8 Practice — Answers

## 1. Give one request on the Campus Events API that returns 401 and one that returns 403. What is the difference?

`GET /auth/me` (or `POST /events`) without a valid `Authorization: Bearer <token>` header returns **401 Unauthorized**, while `POST /events` sent with a logged-in student's token (or `PATCH /events/2` sent by an organiser who does not own that event) returns **403 Forbidden**. **401** means authentication failed: the server cannot verify who you are because the token is missing, invalid, or expired. **403** means authorisation failed: the server verified who you are, but your role or resource ownership does not allow the action.

## 2. The database leaks. Why can the attacker not log in as Dara, even though they have her `passwordHash`? What would change if we had used SHA-256 without a salt?

The login endpoint passes the submitted plaintext password into `argon2.verify(user.passwordHash, dto.password)` rather than comparing hashes directly, so sending the leaked hash itself fails. Because Argon2id is a one-way, memory-hard, salted hash, cracking it offline is very slow and each user's unique salt prevents reusing guesses across accounts. With unsalted SHA-256, hashing is extremely fast on GPUs, identical passwords produce identical hashes, and attackers could recover common passwords almost instantly using precomputed rainbow tables.

## 3. The JWT payload says `"role": "STUDENT"`. A student edits it to `ORGANISER` and sends it. Which line of code refuses it, and why?

Line 29 of `api/src/auth/jwt-auth.guard.ts` refuses it: `const payload = await this.jwt.verifyAsync<JwtPayload>(token);` throws an error, and the `catch` block immediately throws `UnauthorizedException` (401). `verifyAsync` recomputes the cryptographic signature over the token's header and payload using the server's secret (`JWT_SECRET`) and checks it against the signature part of the JWT. Because the student modified the payload without knowing `JWT_SECRET`, the signature no longer matches and the forged token is rejected.

## 4. The Vue router guard already hides `/events/new` from students. Why must the API check the role again?

Frontend code runs inside the user's browser, which is untrusted and can be bypassed completely by sending a direct `POST /events` request with `curl`, `requests.http`, or the browser console. A Vue router guard is only for user experience (keeping users off pages they cannot use), not security. Real access control must always be enforced on the server (`JwtAuthGuard`, `RolesGuard`, and service ownership checks) on every incoming request.

## 5. We keep the token in `localStorage`. What can an XSS attack do with it, and what would an `httpOnly` cookie change?

Any JavaScript injected via an XSS vulnerability can call `localStorage.getItem("campus-events-token")`, steal the JWT, and send it to an attacker's server to impersonate the user from anywhere until the token expires. Storing the token in an `httpOnly` cookie hides it from JavaScript completely (`document.cookie` cannot read it), so XSS cannot exfiltrate the raw token. The browser attaches the cookie automatically on matching requests instead, though you still need XSS prevention and CSRF defenses (such as `SameSite`) because injected scripts can still make requests while the victim's page is open.
