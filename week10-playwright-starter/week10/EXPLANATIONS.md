# Week 10 Playwright — Full Line-by-Line Code Explanation

## Conceptual Questions (`week10/ANSWERS.md`)

1. **In Part D you created the events through the API, but booked through the page. Why not do everything through the page? Why not everything through the API?**
   Creating events through the UI in every booking test would be slow and would repeatedly test the event creation form, coupling booking tests to form changes. Doing everything through the API would only test backend endpoints and never verify that the Vue UI, validation, routing, and user interactions actually work in a real browser.
2. **The 47 Vue component tests pass with a fake API. Name one bug that only a Playwright test can find, and say why the component tests miss it.**
   Playwright catches integration mismatches between the frontend and real backend/database (e.g., wrong endpoint URLs, status codes, CORS headers, or error payload shapes) as well as cross-page router/auth-guard issues. Component tests miss these because they stub the API client and router in isolation.
3. **Why is `await expect(page).toHaveURL('/my-bookings')` reliable when `expect(page.url()).toContain('/my-bookings')` is not?**
   `page.url()` reads the URL synchronously at the exact instant it runs, so it fails if the async booking request and Vue Router navigation have not finished yet. `await expect(page).toHaveURL('/my-bookings')` is a web-first assertion that retries until the URL matches or times out.
4. **Your test passes alone and fails when the whole suite runs. Give two possible causes and how you would find which one it is.**
   Two causes are shared mutable data (e.g., counting all events on `/` while parallel tests create/delete events) and leaked/shared state (reusing an account or leaving dirty rows). Diagnose by running with `--workers=1` (parallelism check), inspecting Playwright traces/screenshots for unexpected items or 409/404 responses, and running `--repeat-each=3` to catch dirty state.
5. **E2 mocks the booking request. What does that test prove, and what does it not prove?**
   E2 proves that when `POST /events/:id/bookings` returns `409 Conflict` with `{ message: 'Only 1 seat(s) left' }`, the UI displays that alert and re-enables the `Book` button. It does not prove that the real NestJS API returns 409 with that payload or that the database prevents overbooking.

---

## Part A: [codegen.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/codegen.spec.ts)

- **L1**: `import { test, expect } from '@playwright/test';` — Imports Playwright's base test runner and web-first assertion helper.
- **L9**: `test('A1: ...', async ({ page }) => {` — Declares test A1 with a fresh, logged-out `page`.
- **L10**: `await page.goto('/');` — Opens the home page using `baseURL` from `playwright.config.ts`.
- **L11**: `await page.getByRole('searchbox', { name: 'Search' }).fill('party');` — Finds the search input by its ARIA role and `aria-label="Search"` and types `'party'`.
- **L12**: `await expect(page.getByRole('article')).toHaveCount(1);` — Waits until only 1 event card (`<article>`) remains visible.
- **L13**: `await page.getByRole('link', { name: 'Welcome Party' }).click();` — Clicks the `Welcome Party` link to navigate to its detail page.
- **L14**: `await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome Party');` — Asserts the `<h1>` on the detail page is `'Welcome Party'`.
- **L15**: `await expect(page.getByText('Student Hall')).toBeVisible();` — Asserts the event location `'Student Hall'` is visible.

---

## Part B: [browse.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/browse.spec.ts)

### B1 ([L7–L13](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/browse.spec.ts#L7-L13))
- **L8**: `await page.goto('/');` — Navigates to the home page.
- **L9**: `await page.getByRole('combobox', { name: 'Category' }).selectOption('sport');` — Selects `<option value="sport">` in the `Category` `<select>`.
- **L10**: `await expect(page.getByRole('article')).toHaveCount(1);` — Asserts only 1 sport event card is shown.
- **L11**: `await expect(page.getByRole('article')).toContainText('Football Friday');` — Confirms that card is `Football Friday`.
- **L12**: `await expect(page.getByRole('link', { name: 'Git Workshop' })).toBeHidden();` — Confirms `Git Workshop` (a workshop, not sport) is filtered out.

### B2 ([L15–L20](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/browse.spec.ts#L15-L20))
- **L16**: `await page.goto('/');` — Navigates to `/`.
- **L17**: `await page.getByRole('searchbox', { name: 'Search' }).fill('zzzz-no-match');` — Types a query that matches no events.
- **L18**: `await expect(page.getByText('No events match your search.')).toBeVisible();` — Asserts the empty-filter message appears.
- **L19**: `await expect(page.getByRole('article')).toHaveCount(0);` — Asserts zero event cards are rendered.

### B3 ([L22–L28](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/browse.spec.ts#L22-L28))
- **L23**: `await page.goto('/');` — Navigates to `/`.
- **L24**: `await page.getByRole('link', { name: 'Football Friday' }).click();` — Opens the full event (`Football Friday`, 22/22 seats).
- **L25**: `await expect(page.getByRole('heading', { level: 1 })).toHaveText('Football Friday');` — Verifies the detail page heading.
- **L26**: `await expect(page.getByText('This event is full.')).toBeVisible();` — Verifies the full-event badge is displayed.
- **L27**: `await expect(page.getByRole('link', { name: 'Log in to book' })).toBeHidden();` — Verifies no booking login link is shown when full.

### B4 ([L30–L38](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/browse.spec.ts#L30-L38))
- **L31**: `await page.goto('/this/page/does/not/exist');` — Visits an unknown route.
- **L32**: `await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();` — Verifies the 404 heading.
- **L33**: `await page.getByRole('link', { name: 'Back to events' }).click();` — Clicks the link back to home.
- **L34**: `await expect(page).toHaveURL('/');` — Verifies navigation returned to `/`.
- **L36**: `await page.goto('/events/99999');` — Visits a non-existent event ID.
- **L37**: `await expect(page.getByRole('alert')).toContainText('Event 99999 not found');` — Verifies the error alert from the API.

---

## Part C: [auth.setup.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/auth.setup.ts) & [login.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/login.spec.ts)

### C5 — [auth.setup.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/auth.setup.ts#L21-L29)
- **L21**: `setup('log in as student', async ({ page }) => {` — Runs in the `setup` project before `chromium` tests.
- **L22–L24**: Instantiates `LoginPage`, navigates to `/login`, and submits `users.student.email` / `users.student.password`.
- **L26**: `await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();` — Waits until login completes and the header updates.
- **L27**: `await expect(page.getByRole('banner').getByText(users.student.name)).toBeVisible();` — Verifies `'Dara'` is shown in the `<header>` (`banner` role).
- **L28**: `await page.context().storageState({ path: STATE.student });` — Saves cookies + `localStorage` (including `campus-events-token`) to `playwright/.auth/student.json`.

### C1 — [login.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/login.spec.ts#L6-L19)
- **L7–L10**: Initializes `requests = []` and attaches `page.on('request', ...)` to record any outgoing request URL containing `'/auth/'`.
- **L12–L14**: Opens `LoginPage` and clicks `submit` with empty fields.
- **L16–L17**: Asserts `'Enter a valid email address.'` and `'Enter your password.'` client-side errors appear.
- **L18**: `expect(requests).toEqual([]);` — Verifies client-side validation blocked any `/auth/` network call.

### C2 — [login.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/login.spec.ts#L21-L28)
- **L22–L24**: Opens `LoginPage` and logs in as `users.student.email` with `'wrong-password'`.
- **L26**: `await expect(login.error).toContainText('Invalid email or password');` — Asserts the API's 401 alert message is displayed.
- **L27**: `await expect(page).toHaveURL('/login');` — Confirms the user stays on `/login`.

### C3 — [login.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/login.spec.ts#L30-L43)
- **L31–L33**: Opens `LoginPage` and clicks `'No account yet? Create one'` to switch `mode` to `'register'`.
- **L35–L37**: Fills `Name` (`'Lina'`), a unique timestamped email (`lina.${Date.now()}@example.edu`) to avoid 409 conflicts, and password.
- **L38**: Clicks `'Create account'`.
- **L40–L42**: Asserts redirect to `/`, `'Lina'` visible in the `banner` header, and `'Log out'` button visible.

### C4 — [login.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/login.spec.ts#L50-L55)
- **L48**: `test.use({ storageState: STATE.student });` — Starts the `logged in as a student` group authenticated as Dara.
- **L51**: `await page.goto('/events/new');` — Attempts to open the organiser-only route as a student.
- **L52**: `await expect(page).toHaveURL('/?denied=1');` — Asserts Vue Router's `beforeEach` guard redirected to `/?denied=1`.
- **L53**: `await expect(page.getByRole('alert')).toContainText('Only organisers can create events.');` — Asserts the denial notice alert.
- **L54**: `await expect(page.getByRole('link', { name: 'New event' })).toBeHidden();` — Confirms the organiser nav link is hidden.

### C6 — [login.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/login.spec.ts#L57-L65)
- **L58–L59**: Opens `/` and clicks `'Log out'`.
- **L61–L62**: Asserts `'Log in'` link is visible and `'My bookings'` link is hidden.
- **L63–L64**: Visits `/my-bookings` and asserts redirect to `/login?redirect=%2Fmy-bookings` (matching encoded or unencoded slash).

---

## Part D: [booking.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/booking.spec.ts) & [organiser.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/organiser.spec.ts)

### D1 — [booking.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/booking.spec.ts#L9-L18)
- **L10**: `const event = await createEvent({ capacity: 5 });` — Creates an isolated 5-seat event via the API fixture (auto-deleted after test).
- **L11–L13**: Opens `/events/${event.id}`, fills `Seats` with `'2'`, and clicks `Book`.
- **L15**: `await expect(page).toHaveURL('/my-bookings');` — Waits for navigation to `/my-bookings`.
- **L16–L17**: Locates the `listitem` containing `event.title` and asserts it shows `'2 seats'`.

### D2 — [booking.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/booking.spec.ts#L20-L41)
- **L21–L25**: Creates a 5-seat event, books 3 seats through the UI, and waits for `/my-bookings`.
- **L27–L28**: Finds the booking row and asserts `'3 seats'`.
- **L30–L33**: Registers a one-time `dialog` listener before clicking `Cancel`, asserts the `confirm()` text includes `Cancel 3 seat(s) for ${event.title}?`, and accepts it.
- **L34–L35**: Clicks `Cancel` and asserts the row disappears.
- **L37–L40**: Queries `GET /events/${event.id}` via `organiserApi`, asserts HTTP 200, and verifies `updated.booked === 0` in the database.

### D3 — [booking.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/booking.spec.ts#L43-L59)
- **L44–L50**: Creates a 3-seat event and records any `POST` requests to `/events/${event.id}/bookings`.
- **L52–L54**: Navigates to the event, enters `'4'` seats, and clicks `Book`.
- **L56–L58**: Asserts `'You can book at most 3 seats.'`, URL stays `/events/${event.id}`, and `posts` is `[]`.

### D4 — [booking.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/booking.spec.ts#L61-L72)
- **L62–L66**: Creates a 5-seat event and books 1 seat, waiting for `/my-bookings`.
- **L68–L71**: Returns to `/events/${event.id}`, tries booking 1 seat again, and asserts the API alert `'You already booked this event'`.

### D5 — [organiser.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/organiser.spec.ts#L4-L33)
- **L5–L6**: Creates two isolated browser contexts (`STATE.organiser` and `STATE.student`), simulating two separate users.
- **L7–L11**: Opens one page per context and generates a unique event title and a future `datetime-local` string (`nextYear-03-15T18:00`).
- **L13–L19**: Organiser navigates to `/events/new`, fills Title, Starts at, Location, Capacity (`2`), submits, and waits for `/events/\d+`.
- **L21–L25**: Student opens `/`, clicks the new event link, books `2` seats, and waits for `/my-bookings`.
- **L27–L28**: Organiser reloads their event page and asserts `'This event is full.'` is visible.
- **L29–L32**: `finally` closes both browser contexts even if an assertion fails.

---

## Part E: [network.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/network.spec.ts)

### E1 ([L4–L14](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/network.spec.ts#L4-L14))
- **L5–L8**: Intercepts `GET ${API_URL}/events`, waits 1500 ms, then calls `route.continue()` to forward to the real API.
- **L10–L13**: Navigates to `/`, asserts `role="status"` shows `'Loading...'`, then waits for `'Git Workshop'` to appear and `status` to hide.

### E2 ([L19–L35](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/network.spec.ts#L19-L35))
- **L20–L26**: Creates an event and mocks `POST ${API_URL}/events/${event.id}/bookings` with HTTP `409` JSON `{ statusCode: 409, message: 'Only 1 seat(s) left', error: 'Conflict' }`.
- **L28–L31**: Opens the event, fills `2` seats, and clicks `Book`.
- **L33–L34**: Asserts the `alert` contains `'Only 1 seat(s) left'` and `bookButton` is re-enabled (`toBeEnabled()`).

### E3 ([L38–L62](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/network.spec.ts#L38-L62))
- **L39–L49**: Configures `test.use({ storageState: ... })` inline with `campus-events-token = 'expired.token.value'` in `localStorage` for `WEB_URL`.
- **L52–L55**: Starts `page.waitForResponse('${API_URL}/auth/me')` before `page.goto('/')`, then asserts `res.status() === 401`.
- **L57–L60**: Asserts `'Log in'` and `'Git Workshop'` are visible and `localStorage.getItem('campus-events-token')` is `null`.

---

## Part F: [flaky.spec.ts](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/flaky.spec.ts)

- **F1** ([L11–L18](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/flaky.spec.ts#L11-L18)): Replaced synchronous `expect(page.url()).toContain('/my-bookings')` on **L17** with `await expect(page).toHaveURL('/my-bookings')` so Playwright waits for the async POST and router navigation.
- **F3** ([L20–L30](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/flaky.spec.ts#L20-L30)): Added `page.once('dialog', d => d.accept())` on **L27** before clicking `Cancel` (**L28**) because Playwright auto-dismisses `confirm()` dialogs by default.
- **F4** ([L32–L40](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/flaky.spec.ts#L32-L40)): Replaced past date `'2026-11-20T10:00'` on **L36** with `${new Date().getFullYear() + 1}-03-15T10:00` so future-date validation passes.
- **F2** ([L43–L48](file:///c:/Main/Github/Y3-S1-Internet-Programming/week10-playwright-starter/e2e/tests/flaky.spec.ts#L43-L48)): Replaced `page.getByText('Workshop')` on **L46** (which matched the category badge / multiple elements) with `page.getByRole('link', { name: 'Git Workshop' })`.
