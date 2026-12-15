# Milestone 3 – Integrated App, Auth & Security Audit

## 1. M3 Requirements Checklist

- [x] **Frontend calls the real API; the mock is gone** (`web/src/services/adoptionService.ts`, `web/src/data/` removed)
- [x] **Registration, login, logout; passwords hashed** (`bcryptjs` 10 rounds, `POST /auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me`)
- [x] **Guards on the API for authentication, roles, and ownership** (`JwtAuthGuard`, `RolesGuard`, owner-or-admin checks returning `401` / `403`)
- [x] **Route guards in Vue; the UI hides what a role cannot do** (`router.beforeEach`, `NavHeader.vue`, `AnimalCard.vue`, `ManageView.vue`)
- [x] **Security checklist run and verified** (see Section 3)
- [ ] **3-minute demo in the practice session** (ready to present using Section 4)
- [x] **Explain: token storage & XSS vs CSRF** (see Section 2)

---

## 2. Conceptual Explanation: Token Storage (XSS vs. CSRF)

> **Question:** *Where is the token stored in the browser, and what attack does that choice protect against or expose?*

In Paw Finder, the JWT `accessToken` is stored in **`localStorage`** (key: `pawfinder_token` in `web/src/services/adoptionService.ts`) and sent explicitly on protected requests in the `Authorization: Bearer <token>` header.

- **What it protects against — CSRF (Cross-Site Request Forgery):**
  - Browsers automatically attach cookies on cross-site requests, which allows malicious third-party sites to forge requests on a logged-in user's behalf.
  - Because `localStorage` is never sent automatically by the browser and requires JavaScript on the exact origin to read and attach the `Authorization` header, cross-site requests from other origins cannot include the token.
- **What it exposes — XSS (Cross-Site Scripting):**
  - Any JavaScript executing on the application's origin can call `localStorage.getItem('pawfinder_token')`. If an attacker injects malicious JS (XSS), they can steal the JWT until it expires.
- **Contrast with `HttpOnly` Cookies:**
  - `HttpOnly` cookies cannot be read by JavaScript (mitigating direct token theft via XSS), but are sent automatically by browsers on requests to the domain—meaning you must defend against CSRF with `SameSite=Lax/Strict` and CSRF tokens.
- **Mitigations applied in Paw Finder:**
  - Vue templates auto-escape all interpolated expressions (`{{ ... }}`) and we never use `v-html` with user input.
  - Strict server-side DTO validation (`ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true`).
  - CORS restricted to `FRONTEND_URL` (`http://localhost:5173`).
  - Tokens expire (`JWT_EXPIRES_IN=1d`) and `JWT_SECRET` lives only in `.env`.

---

## 3. Week 9 Security Checklist Audit

| Check | Status | Implementation in Paw Finder |
| :--- | :---: | :--- |
| **Password Hashing** | Pass | `bcryptjs` with 10 salt rounds in `AuthService`, `AccountsService`, and `api/prisma/seed.ts`. |
| **No Password Leaks** | Pass | `ACCOUNT_PUBLIC_SELECT` omits `password`; `AuthService.login` strips `password` before returning `account`. |
| **JWT Secret Isolation** | Pass | `JWT_SECRET` read from `api/.env` (git-ignored via root `.gitignore`). |
| **Privilege Escalation Prevention** | Pass | `RegisterDto` excludes `role` and `banned`; `AuthService.register` hardcodes `role: 'USER'`; `AccountsService.update` restricts `banned` to `ADMIN`. |
| **Ownership Enforcement** | Pass | `POST /animals` derives `accountId` from JWT for `USER`; `PATCH`/`DELETE` on `/animals/:id` & `/accounts/:id` throw `403 Forbidden` for non-owners. |
| **Role-Based Access Control** | Pass | `POST /accounts` and `POST/PATCH/DELETE /categories` require `JwtAuthGuard` + `@Roles('ADMIN')`. |
| **SQL Injection & XSS** | Pass | Prisma parameterizes all queries (no user-input raw SQL); Vue escapes templates (no `v-html`). |
| **CORS & Validation** | Pass | CORS limited to `FRONTEND_URL`; global `ValidationPipe` + `AllExceptionsFilter` prevent mass-assignment and stack-trace leaks. |

---

## 4. 3-Minute Class Demo Script

### Seeded Test Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Shelter (`USER`)** | `contact@happypaws.org` | `password123` |
| **Admin (`ADMIN`)** | `admin@pawfinder.org` | `admin123` |

### Demo Flow
1. **Unauthenticated guard:** Visit `http://localhost:5173/manage` while logged out → Vue Router redirects to `/login`.
2. **Browse real DB data:** Open `/home`, `/search`, `/map` (all served live from NestJS + PostgreSQL).
3. **Register / Log In (`USER`):** Sign in as `contact@happypaws.org` / `password123` → `Manage` and `Log Out` appear in `NavHeader`.
4. **CRUD + Ownership:** Go to `/manage`, create a new pet, edit it, and delete it. Show that Swagger (`http://localhost:3000/api/docs`) returns `403 Forbidden` if this `USER` tries to `PATCH /animals/2` (owned by Account #2).
5. **Admin Role & Logout:** Log out, sign in as `admin@pawfinder.org` / `admin123` → `Admin` badge appears, `Admin: Manage Categories` panel is visible, and Admin can manage any listing. Click `Log Out` → token cleared and `/manage` is blocked again.
