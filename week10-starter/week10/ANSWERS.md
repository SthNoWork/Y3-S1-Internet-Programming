# Week 10: Testing Campus Events — Answers

1. **The unit tests pass with a fake `PrismaService`. Name two bugs they can never find, and the kind of test that finds them.**
   Unit tests with a mocked `PrismaService` cannot catch database-level bugs such as missing constraints (e.g., a missing `@@unique` index), real PostgreSQL query errors, or concurrency race conditions. They also cannot catch HTTP-layer wiring issues like missing `ValidationPipe` rules, wrong route decorators, or broken auth guards. **End-to-end (e2e) tests** running against a real test database catch both.

2. **Why do the e2e tests use their own database, reset before every test, and run one file at a time?**
   Using a separate test database (`campus_events_test`) keeps development data safe from destructive test resets. Resetting before every test ensures each test starts from a known, isolated state so earlier tests cannot affect later ones. Running one file at a time prevents parallel test suites from interfering with each other while resetting and querying the same tables.

3. **A double click sends two bookings at the same moment. Why does "find a booking first, then create one" not stop it, when the unique constraint does?**
   With "find first, then create," both concurrent requests can run `find` before either inserts, see no existing booking, and both proceed to create one (a TOCTOU race condition). A database `@@unique([userId, eventId])` constraint is enforced atomically by PostgreSQL at insert time, so only one insert can succeed and the second fails with `P2002`.

4. **Coverage is 100% for a service. Does that mean the service has no bugs? Give an example.**
   No—100% coverage only proves every line ran during tests, not that every edge case or invariant was verified. For example, if `BookingsService.create` had `booked: { lt: event.capacity - dto.seats }` instead of `lte`, every line could still execute while silently rejecting valid bookings for the last available seat.

5. **In Part B you checked what the app sent to the API and what the user sees, not the component's variables. Why is that better?**
   Checking rendered output (text, roles, form fields) and outgoing API requests verifies the actual user experience and network contract instead of coupling tests to private implementation details. This allows internal state or component structure to be refactored freely without breaking tests, while still catching real UI or payload bugs.
