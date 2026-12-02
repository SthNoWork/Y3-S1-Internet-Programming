# NestJS Architecture & CRUD Guide (Paw Finder)

Study guide tied to the real code in `backend/src/`.

---

## 1. Building blocks

| Piece | Job | Paw Finder example |
| :--- | :--- | :--- |
| **Module** | Groups related controller + providers | `AnimalsModule` |
| **Controller** | Maps HTTP routes to methods; no business logic | `AnimalsController` |
| **Service (provider)** | Business logic + database access | `AnimalsService` |
| **DTO** | Shape/validation of request bodies | `CreateAnimalDto` |
| **Dependency Injection** | Nest builds objects and passes them to constructors | `constructor(private readonly prisma: PrismaService)` |

Folder layout (one module per resource):

```text
backend/src/
├── app.module.ts            # imports every module
├── main.ts                  # bootstrap: CORS, pipes, filter, Swagger
├── prisma/                  # global PrismaModule + PrismaService
├── accounts/                # controller, service, dto/
├── animals/                 # controller, service, dto/
├── categories/              # controller, service, dto/
├── species/                 # controller, service (read-only)
└── common/filters/          # AllExceptionsFilter
```

## 2. PrismaModule (global) and lifecycle

```ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() { await this.$connect(); }
  async onModuleDestroy() { await this.$disconnect(); }
}
@Global() @Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
```

- `@Global()` → every module can inject `PrismaService` without importing `PrismaModule`.
- `OnModuleInit` opens the DB connection on startup; `OnModuleDestroy` closes it on shutdown.
- Other places this pattern is used: Redis client, mail transporter, message-queue connection.

## 3. Route & parameter decorators

| Decorator | Meaning | Example |
| :--- | :--- | :--- |
| `@Controller('animals')` | Route prefix | all routes under `/animals` |
| `@Get() @Post() @Patch(':id') @Delete(':id')` | HTTP method + path | `PATCH /animals/3` |
| `@Param('id', ParseIntPipe)` | Path param, converted to `number`; non-numeric → `400` | `/animals/abc` → 400 |
| `@Query('q')` | Query string value | `/animals?q=beagle` |
| `new ParseIntPipe({ optional: true })` | Optional numeric query param | `?speciesId=1` |
| `@Body() dto` | Parsed + validated JSON body | `POST /animals` |
| `@HttpCode(201)` / `204` | Override default status | create → `201`, delete → `204` |

Defaults: `POST` returns `201` only because we set it; `DELETE` returns `204` with an empty body.

## 4. Prisma query patterns used

### `select` vs `include`
- `select` = **allow-list** of columns. Accounts use it so `password` can never leak:
  ```ts
  select: { id: true, name: true, email: true, /* no password */ }
  ```
- `include` = return the whole row **plus** relations. Animals use it for `species`, `categories`, `account`.

### Not found → 404
```ts
const animal = await this.prisma.animal.findUnique({ where: { id }, include: ANIMAL_INCLUDE });
if (!animal) throw new NotFoundException(`Animal with ID ${id} not found`);
```
`update`/`remove` call `findOne` first, so a missing id gives a clean `404`.

### Many-to-many tags: `connect` vs `set`
- **Create** → `categories: { connect: [{ id: 1 }, { id: 2 }] }` (link existing tags).
- **Update** → `categories: { set: [{ id: 3 }] }` (replace the whole list; omit to leave tags untouched).

### Dynamic filters (`GET /animals`)
Build a `Prisma.AnimalWhereInput` only from provided params: `q` → `OR` of `contains` + `mode: 'insensitive'`; `categoryId` → `categories: { some: { id } }`.

### Dates
DTO receives a string `'2023-08-15'`; the service converts with `new Date(birthDate)` for the `@db.Date` column.

## 5. Request lifecycle: `POST /animals`

```mermaid
sequenceDiagram
    participant C as Client (Vue)
    participant M as main.ts (CORS, ValidationPipe)
    participant Ctl as AnimalsController
    participant S as AnimalsService
    participant P as PrismaService
    participant DB as PostgreSQL
    participant F as AllExceptionsFilter

    C->>M: POST /animals {json}
    M->>M: CORS check, validate body vs CreateAnimalDto
    alt invalid body
        M->>F: BadRequestException
        F-->>C: 400 {statusCode, message[], error}
    else valid
        M->>Ctl: create(dto)
        Ctl->>S: create(dto)
        S->>P: animal.create(connect categories)
        P->>DB: INSERT (+ join rows)
        alt FK/unique violation
            DB-->>P: error (P2003/P2002)
            P-->>F: PrismaClientKnownRequestError
            F-->>C: 400 / 409 JSON
        else ok
            DB-->>S: new row
            S-->>C: 201 Animal (with species, tags, shelter)
        end
    end
```

## 6. Defence Q&A

1. **Why separate controller and service?** Controller = HTTP concerns; service = logic that is reusable and unit-testable without HTTP.
2. **Why `@Global()` PrismaModule?** One shared DB client everywhere, no repeated imports.
3. **How do you keep passwords out of responses?** Explicit `select` allow-list, covered by a unit test.
4. **`connect` vs `set`?** `connect` adds links on create; `set` replaces the full link list on update.
5. **What status does DELETE return and why?** `204 No Content` – nothing useful to send back.
6. **Trace a request click → DB:** see the diagram above.
7. **Live-change ideas:** add a `status` filter value, add a field to `Animal` (schema → migrate → DTO → service), add a `GET /animals/count`.
