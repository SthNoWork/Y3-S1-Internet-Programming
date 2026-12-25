# Workspace Summary

## Stack & Commands

- Course repo: Year 3 Semester 1 Internet Programming (Vue 3, TypeScript, NestJS 12, Prisma, PostgreSQL, Vitest, Playwright, Socket.IO, SSE)
- `animal-adoption/`: Main project (`api/`: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run build`; `web/`: `npx vitest run`, `npm run lint`, `npm run build`, `npm run test:e2e`)
- `week11-starter/`, `week12-starter/`: Campus Events API + Web practices (`api/`: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run build`; `web/`: `npx vitest run`)
- `week12-extra-starter/`: Print Queue API + Web practice (in-memory, no DB; `api/`: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run build`; `web/`: `npx vitest run`)

## Architecture & Boundaries

- `animal-adoption/` - Full-stack Paw Finder animal adoption project (M0–M4 complete; see `animal-adoption/workspace-summary.md`)
- `week11-starter/` - Week 11 practice: server-side pagination, image uploads, Prisma exception mapping, Swagger (`/docs`), Vue `FormData` upload
- `week12-starter/` - Week 12 practice: Socket.IO live seats & notifications, hourly `@Cron` reminders, Vue socket listener
- `week12-extra-starter/` - Week 12 extra practice: `202 Accepted` background print worker with exponential backoff, SSE (`@Sse('stream')`), `@Cron` cleanup, `DELETE /jobs/:id`
- `week11/`, `week12/` - Written explain-it answers (`ANSWERS.md`, `ANSWERS-extra.md`)
- `campus-events-*`, `week09-starter/`, `week10-starter/`, `week10-playwright-starter/`, `practice/` - Earlier weekly labs and demos

## File Map

- `W11-W12-STUDY-GUIDE.md` - Consolidated learning guide covering W11, W12, and W12 Extra
- `week11/ANSWERS.md` - Week 11 explain-it answers
- `week12/ANSWERS.md` - Week 12 explain-it answers
- `week12/ANSWERS-extra.md` - Week 12 Extra explain-it answers
- `animal-adoption/workspace-summary.md` - Detailed symbol and file index for Paw Finder
- `animal-adoption/docs/M4_EXPLANATION.md` - M4 checklist, stretch deep dive, and oral defence notes
- `animal-adoption/README.md` - Setup, env vars, test accounts, and Swagger links for Paw Finder

## Symbol Index

- `week11-starter/api/src/events/dto/list-events.query.ts` - `ListEventsQuery` (`sort`, `order`, `page`, `pageSize`)
- `week11-starter/api/src/events/events.service.ts` - `EventsService.findAll()` (`$transaction` pagination)
- `week11-starter/api/src/events/events.controller.ts` - `EventsController.uploadImage()` (`POST /events/:id/image`)
- `week11-starter/api/src/common/prisma-exception.filter.ts` - `toHttpException()` (`P2002`→409, `P2025`→404, `P2003`→409)
- `week12-starter/api/src/realtime/realtime.gateway.ts` - `RealtimeGateway` (`handleConnection`, `seatsChanged`, `notify`)
- `week12-starter/api/src/realtime/reminders.service.ts` - `RemindersService.sendReminders(now?)` (`@Cron`)
- `week12-extra-starter/api/src/jobs/print-worker.ts` - `PrintWorker` (`wake`, `drain`, `print` with backoff)
- `week12-extra-starter/api/src/jobs/jobs.controller.ts` - `JobsController` (`@Sse('stream')`, `POST /jobs` `202`, `DELETE /jobs/:id`)
- `week12-extra-starter/api/src/jobs/cleanup.service.ts` - `CleanupService.removeFinished(now?)` (`@Cron`)
- `animal-adoption/api/src/config/env.validation.ts` - `validateEnv()`
- `animal-adoption/api/src/animals/animals.service.ts` - `AnimalsService.findAll(query)` (`Page<Animal>`)
- `animal-adoption/api/src/accounts/accounts.service.ts` - `AccountsService.findAll(query)` (`Page<Account>`)
