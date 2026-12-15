# Paw Finder Full End-to-End Test Plan

> **Stack:** Vue 3 (`http://localhost:5173`) · NestJS API (`http://localhost:3000`) · PostgreSQL (`localhost:5432`)  
> **Automated Suite:** [`web/e2e/full-stack.spec.ts`](../web/e2e/full-stack.spec.ts) (`4 passed` in `10.7s` via Edge)

---

## 1. Public Navigation & Views (Logged Out)

- [x] **Root Redirect (`/` → `/home`):** Navigating to `http://localhost:5173/` redirects to `/home`.
- [x] **Header Links (Guest):** `NavHeader` shows `Home`, `Search`, `Map`, `Log In`, `Sign Up` (and hides `Manage`, `Log Out`).
- [x] **Home View (`/home`):** Loads featured animals from live API (`GET /animals`) with no horizontal overflow.
- [x] **Search View (`/search`):**
  - [x] Text search filters animals by name (`Bella`).
  - [x] Species pill filter (`Dog`) narrows results.
  - [x] Category pill filter (`Active`) + `Match Any` toggle updates results.
  - [x] Empty state renders when query matches nothing (`zzz_no_match`), and `Clear All Filters` resets all filters.
- [x] **Map View (`/map`):**
  - [x] Renders Leaflet map (non-zero height) with shelter markers from `GET /accounts`.
  - [x] Clicking a marker opens its popup with `Visit Shelter` link.
  - [x] Navigating to `/map?accountId=1` auto-focuses `Happy Paws Rescue`.
- [x] **Account Detail View (`/account/:id`):**
  - [x] `/account/1` displays `Happy Paws Rescue` and its animals.
  - [x] `/account/99999` shows `No Account found!` state cleanly.

---

## 2. Authentication & Route Guards

- [x] **Auth Route Guard (`/manage`):** Visiting `/manage` while logged out redirects to `/login`.
- [x] **Sign Up Validation (`/signup`):** Submitting empty form shows inline client-side validation errors. *(Live `POST /auth/register` omitted from E2E to avoid leaving extra accounts in PostgreSQL.)*
- [x] **Log In Validation (`/login`):**
  - [x] Empty/invalid email shows inline validation errors.
  - [x] Wrong password returns API error (`Invalid email or password`).
  - [x] Logging in with `contact@happypaws.org` / `password123` succeeds (`200`), shows `Manage`, `Log Out` in header, and redirects to `/account`.
- [x] **Guest Guard (`/login`):** Visiting `/login` while logged in redirects to `/account`.
- [x] **Session Persistence:** Reloading the page keeps the user logged in (`GET /auth/me`).
- [x] **Log Out:** Clicking `Log Out` returns to `/login` and blocks `/manage`.

---

## 3. Shelter (`USER`) Dashboard (`/manage`)

- [x] **Profile Edit & Leaflet Location Picker:** Opening `Edit` on `ProfileCard`, clicking `Pick on Map` renders `.picker-map`, and saving without typing a password succeeds.
- [x] **Animal Validation:** Submitting empty animal form shows inline errors (`Animal name is required`, `Please select a birth date`, `Description is required`, `Please specify requirements`).
- [x] **Animal CRUD:**
  - [x] **Create (`POST /animals`):** Creating `TestPup` adds it to the list and persists after reload.
  - [x] **Edit (`PATCH /animals/:id`):** Editing `TestPup` → `TestPupEdited` updates the card.
  - [x] **Delete (`DELETE /animals/:id`):** Deleting `TestPupEdited` removes it cleanly.
- [x] **Ownership UI:** `USER` sees their own animals and does not see `Admin: Manage Categories`.

---

## 4. Admin (`ADMIN`) Role (`/manage`)

- [x] **Admin Login:** Logging in as `admin@pawfinder.org` / `admin123` displays the `Admin` badge in `NavHeader`.
- [x] **All Listings Access:** `/manage` shows animals across multiple shelters (`Bella` and `Milo`).
- [x] **Admin Category Management:** `Admin: Manage Categories` section is visible:
  - [x] Adding `E2ETestTag` (`POST /categories`) appears in the tag list.
  - [x] Deleting `E2ETestTag` (`DELETE /categories/:id`) removes it cleanly.

---

## 5. Console & Network Health

- [x] **0** uncaught JavaScript `pageerror`s and **0** unexpected console errors across all 4 tests.
- [x] **0** `5xx` server responses.
