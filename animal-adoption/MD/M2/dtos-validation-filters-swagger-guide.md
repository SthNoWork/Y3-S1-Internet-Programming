# DTOs, Validation, Error Filter & Swagger Guide (Paw Finder)

Study guide tied to `backend/src/**/dto/`, `common/filters/`, and `main.ts`.

---

## 1. What is a DTO?

A **Data Transfer Object** is a class describing the exact shape of a request body. Decorators from `class-validator` state the rules; Nest's `ValidationPipe` enforces them **before** your controller runs.

```ts
export class CreateAnimalDto {
  @IsNotEmpty({ message: 'Animal name is required' })
  @IsString()
  name: string;

  @IsDateString({}, { message: 'Birth date must be a valid ISO date string (YYYY-MM-DD)' })
  birthDate: string;

  @IsIn(['male', 'female'], { message: 'Gender must be male or female' })
  gender: string;

  @IsOptional() @IsArray() @IsInt({ each: true })
  categoryIds?: number[];
}
```

| Decorator | Checks | Other uses |
| :--- | :--- | :--- |
| `@IsString()` / `@IsNotEmpty()` | text, not empty | names, titles |
| `@IsEmail()` | email format | `CreateAccountDto.email` |
| `@MinLength(6)` | min length | passwords |
| `@IsInt()` / `@Min(1)` | whole number, lower bound | foreign-key ids |
| `@IsNumber() @Min(-90) @Max(90)` | range | latitude |
| `@IsIn([...])` | allowed values | `gender`, `status` |
| `@IsUrl()` / `{ each: true }` | URL, per array item | image URLs |
| `@IsOptional()` | skip rules when absent | optional fields |

## 2. `PartialType` for PATCH

```ts
export class UpdateAnimalDto extends PartialType(CreateAnimalDto) {}
```
Copies all fields **and their validation rules** but makes every field optional → partial updates. Imported from `@nestjs/swagger` so the Swagger docs also show the fields.

## 3. Global ValidationPipe (`main.ts`)

```ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
```

| Option | Effect |
| :--- | :--- |
| `whitelist: true` | strips properties not in the DTO |
| `forbidNonWhitelisted: true` | rejects them with `400` instead of silently stripping (blocks mass-assignment, e.g. sending `banned: true`) |
| `transform: true` | converts payload to the DTO class instance / types |

Result for `POST /animals` with `{}`:
```json
{ "statusCode": 400, "message": ["Animal name is required", "..."], "error": "Bad Request" }
```

## 4. Global exception filter

`AllExceptionsFilter` (`@Catch()` = catch everything) forces **every** error into the course format `{ statusCode, message: string[], error }`.

| Source | Becomes |
| :--- | :--- |
| `HttpException` (`NotFoundException`, validation `BadRequestException`) | its own status; `message` normalised to an array |
| Prisma `P2002` unique violation | `409 Conflict` (e.g. duplicate email / tag name) |
| Prisma `P2003` foreign key violation | `400 Bad Request` (e.g. `speciesId: 999`) |
| Prisma `P2025` record not found | `404 Not Found` |
| anything else | `500` + generic message (no stack trace / DB details leaked) |

Registered with `app.useGlobalFilters(new AllExceptionsFilter())`.

## 5. CORS

```ts
app.enableCors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
});
```
The browser blocks cross-origin calls unless the server allows the origin. Only the Vite dev server may call the API. (CORS protects **browsers**; it is not authentication.)

## 6. Swagger / OpenAPI

- Package: `@nestjs/swagger`. `DocumentBuilder` sets title/version; `SwaggerModule.setup('api/docs', app, document)` serves the UI.
- `@ApiTags('animals')` groups routes; `@ApiProperty()` / `@ApiPropertyOptional()` on DTO fields document the body; `@ApiQuery()` documents optional query params.
- Open `http://localhost:3000/api/docs` and use **Try it out**.

## 7. M2 security audit checklist

- [ ] `GET /accounts` and `/accounts/:id` never contain `password`.
- [ ] No string-concatenated SQL (Prisma parameterises everything). Note: the seed uses `$executeRawUnsafe` only with hard-coded table names.
- [ ] `.env` ignored by git; `.env.example` has placeholders only.
- [ ] CORS limited to the Vite origins.
- [ ] Unknown body fields rejected (`forbidNonWhitelisted`).
- [ ] Errors never expose stack traces.

## 8. Midterm / defence practice Q&A

1. **Difference between `whitelist` and `forbidNonWhitelisted`?** Strip silently vs reject with `400`.
2. **Why validate on the server if the form already validates?** The client can be bypassed (cURL, Postman); the server is the only trusted check.
3. **`400` vs `404` vs `409`?** Bad input / missing resource / conflicts with existing unique data.
4. **What does `PartialType` do?** All fields optional, rules kept → PATCH.
5. **Why map Prisma `P2002` to `409`?** The request was valid but clashes with existing data (duplicate email).
6. **Where does `ValidationPipe` run?** Before the controller method, after routing.
7. **Live-change ideas:** add `@MaxLength(50)` to `name`; make `phone` required; add a new allowed `status`; add a custom message for `speciesId`.
