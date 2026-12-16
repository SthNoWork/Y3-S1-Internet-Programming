# Week 10 Answers (Playwright)

1. **In Part D you created the events through the API, but booked through the page. Why not do everything through the page? Why not everything through the API?**
   Creating events through the UI in every booking test would be slow and would repeatedly test the event creation form, coupling booking tests to form changes. Conversely, doing everything through the API would only test backend endpoints and never verify that the Vue UI, validation, routing, and user interactions actually work in a real browser.

2. **The 47 Vue component tests pass with a fake API. Name one bug that only a Playwright test can find, and say why the component tests miss it.**
   A Playwright test can catch a mismatch between the frontend's request/response expectations and the real API or database (such as a wrong endpoint URL, status code, CORS header, or error payload shape), or a routing/auth-guard issue across pages. Component tests miss these because they stub the API client and router in isolation rather than running against the real NestJS server and PostgreSQL database.

3. **Why is `await expect(page).toHaveURL('/my-bookings')` reliable when `expect(page.url()).toContain('/my-bookings')` is not?**
   `page.url()` reads the current URL synchronously at the exact moment it is called, so it fails immediately if the asynchronous booking request and Vue Router navigation have not finished yet. `await expect(page).toHaveURL('/my-bookings')` is a web-first assertion that automatically retries until the URL matches or the timeout expires.

4. **Your test passes alone and fails when the whole suite runs. Give two possible causes and how you would find which one it is.**
   Two common causes are shared mutable data (e.g., counting all events on the home page while parallel tests create or delete events) and leaked/shared state such as reusing an account or failing to isolate test data. You can diagnose which one it is by running the failing test with `--workers=1` (to check if parallelism causes it), inspecting the Playwright trace/screenshots for unexpected items or 409/404 responses, and running `--repeat-each=3` to see if the test itself leaves dirty state.

5. **E2 mocks the booking request. What does that test prove, and what does it not prove?**
   E2 proves that when the booking API returns a `409 Conflict` JSON error with a `message` field, the Vue detail page displays that alert and re-enables the Book button so the user can try again. It does not prove that the real NestJS API actually returns status 409 with that exact payload under concurrent/over-capacity booking conditions, nor that the database prevents overbooking.
