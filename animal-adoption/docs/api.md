# Paw Finder API Contract

Base URL: `http://localhost:3000` · Swagger UI: [`http://localhost:3000/docs`](http://localhost:3000/docs) *(also [`/api/docs`](http://localhost:3000/api/docs))*

> Protected routes require `Authorization: Bearer <accessToken>`.

## Endpoints

| Method   | Path              | Who can call  | Request body       | Success                       | Errors                   | Description                                           |
| :------- | :---------------- | :------------ | :----------------- | :---------------------------- | :----------------------- | :---------------------------------------------------- |
| `POST`   | `/auth/register`  | public        | `RegisterDto`      | `201 { accessToken, account }`| `400`, `409`             | Register a `USER` shelter account (bcrypt hashed)     |
| `POST`   | `/auth/login`     | public        | `LoginDto`         | `200 { accessToken, account }`| `400`, `401`, `403`      | Authenticate and issue JWT (`403` if banned)          |
| `POST`   | `/auth/logout`    | logged in     | _None_             | `204`                         | `401`                    | Stateless logout acknowledgment                       |
| `GET`    | `/auth/me`        | logged in     | _None_             | `200 Account`                 | `401`, `404`             | Get currently authenticated account (no password)     |
| `GET`    | `/animals`        | public        | _None_             | `200 Page<Animal>`            | `400`                    | Paginated animals with filters & sorting (see below)  |
| `GET`    | `/animals/:id`    | public        | _None_             | `200 Animal`                  | `400`, `404`             | Get one animal with species, tags, shelter            |
| `POST`   | `/animals`        | logged in     | `CreateAnimalDto`  | `201 Animal`                  | `400`, `401`             | Create animal listing (`accountId` from JWT for USER) |
| `PATCH`  | `/animals/:id`    | owner / admin | `UpdateAnimalDto`  | `200 Animal`                  | `400`, `401`, `403`, `404`| Partially update an animal                           |
| `DELETE` | `/animals/:id`    | owner / admin | _None_             | `204`                         | `400`, `401`, `403`, `404`| Delete an animal                                      |
| `GET`    | `/accounts`       | public        | _None_             | `200 Page<Account>`           | `400`                    | Paginated shelters (`?q`, `?page`, `?pageSize`; never includes `password`) |
| `GET`    | `/accounts/:id`   | public        | _None_             | `200 Account`                 | `400`, `404`             | Get one shelter with its animals                      |
| `POST`   | `/accounts`       | admin         | `CreateAccountDto` | `201 Account`                 | `400`, `401`, `403`, `409`| Admin-only account creation                           |
| `PATCH`  | `/accounts/:id`   | owner / admin | `UpdateAccountDto` | `200 Account`                 | `400`, `401`, `403`, `404`, `409` | Update shelter profile (`banned` is admin-only) |
| `DELETE` | `/accounts/:id`   | owner / admin | _None_             | `204`                         | `400`, `401`, `403`, `404`| Delete account (cascades to its animals)              |
| `GET`    | `/categories`     | public        | _None_             | `200 Category[]`              | -                        | List tags                                             |
| `GET`    | `/categories/:id` | public        | _None_             | `200 Category`                | `400`, `404`             | Get one tag                                           |
| `POST`   | `/categories`     | admin         | `CreateCategoryDto`| `201 Category`                | `400`, `401`, `403`, `409`| Create a tag (name must be unique)                    |
| `PATCH`  | `/categories/:id` | admin         | `UpdateCategoryDto`| `200 Category`                | `400`, `401`, `403`, `404`, `409` | Rename a tag                                  |
| `DELETE` | `/categories/:id` | admin         | _None_             | `204`                         | `400`, `401`, `403`, `404`| Delete a tag                                          |
| `GET`    | `/species`        | public        | _None_             | `200 Species[]`               | -                        | List species (lookup)                                 |
| `GET`    | `/species/:id`    | public        | _None_             | `200 Species`                 | `400`, `404`             | Get one species                                       |

### Pagination Shape (`Page<T>`)

```json
{
  "items": [],
  "total": 10,
  "page": 1,
  "pageSize": 10
}
```

### `GET /animals` query parameters (all optional)

| Param                | Type            | Default | Example                    | Meaning                                                           |
| :------------------- | :-------------- | :------ | :------------------------- | :---------------------------------------------------------------- |
| `q`                  | string          | -       | `?q=bella`                 | Case-insensitive match on name, description, species, tag, shelter |
| `location`           | string          | -       | `?location=happy`          | Case-insensitive match on shelter name, description, or notes     |
| `speciesId`          | int             | -       | `?speciesId=1`             | Only this species                                                 |
| `speciesIds`         | comma-sep ints  | -       | `?speciesIds=1,2`          | Match any of these species IDs                                    |
| `categoryId`         | int             | -       | `?categoryId=4`            | Only animals carrying this tag                                    |
| `categoryIds`        | comma-sep ints  | -       | `?categoryIds=1,3`         | Multi-select category filter                                      |
| `matchAllCategories` | `true`/`false`  | `true`  | `?matchAllCategories=false`| `true` = must have all tags; `false` = must have at least one tag |
| `accountId`          | int             | -       | `?accountId=1`             | Only animals of this shelter                                      |
| `status`             | enum string     | -       | `?status=available`        | `available`, `pending`, or `adopted`                              |
| `sort`               | enum string     | `id`    | `?sort=name`               | One of `id`, `name`, `birthDate`                                  |
| `order`              | `asc`/`desc`    | `desc`  | `?order=asc`               | Sort direction (newest first by default)                          |
| `page`               | int (>= 1)      | `1`     | `?page=2`                  | Page number                                                       |
| `pageSize`           | int (1..50)     | `10`    | `?pageSize=10`             | Items per page                                                    |

## Error Format (all endpoints)

```json
{
  "statusCode": 400,
  "message": ["Birth date must be a valid ISO date string (YYYY-MM-DD)"],
  "error": "Bad Request"
}
```

| Status | When                                                                            |
| :----- | :------------------------------------------------------------------------------ |
| `400`  | DTO validation failed, unknown property sent, non-numeric `:id`, invalid sort/pageSize |
| `401`  | Missing, invalid, or expired Bearer JWT / invalid login credentials             |
| `403`  | Valid token, but wrong role (e.g. non-`ADMIN`), non-owner, or banned account    |
| `404`  | Record with that `:id` does not exist                                           |
| `409`  | Unique value already used (e.g. duplicate account email, tag name)              |
| `500`  | Unexpected server error (details are never leaked)                              |
