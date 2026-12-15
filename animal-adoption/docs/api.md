# Paw Finder API Contract

Base URL: `http://localhost:3000` · Swagger UI: `http://localhost:3000/api/docs`

> Protected routes require `Authorization: Bearer <accessToken>`.

## Endpoints

| Method   | Path              | Who can call  | Request body       | Success                       | Errors                   | Description                                           |
| :------- | :---------------- | :------------ | :----------------- | :---------------------------- | :----------------------- | :---------------------------------------------------- |
| `POST`   | `/auth/register`  | public        | `RegisterDto`      | `201 { accessToken, account }`| `400`, `409`             | Register a `USER` shelter account (bcrypt hashed)     |
| `POST`   | `/auth/login`     | public        | `LoginDto`         | `200 { accessToken, account }`| `400`, `401`, `403`      | Authenticate and issue JWT (`403` if banned)          |
| `POST`   | `/auth/logout`    | logged in     | _None_             | `204`                         | `401`                    | Stateless logout acknowledgment                       |
| `GET`    | `/auth/me`        | logged in     | _None_             | `200 Account`                 | `401`, `404`             | Get currently authenticated account (no password)     |
| `GET`    | `/animals`        | public        | _None_             | `200 Animal[]`                | `400`                    | List animals; supports filters (see below)            |
| `GET`    | `/animals/:id`    | public        | _None_             | `200 Animal`                  | `400`, `404`             | Get one animal with species, tags, shelter            |
| `POST`   | `/animals`        | logged in     | `CreateAnimalDto`  | `201 Animal`                  | `400`, `401`             | Create animal listing (`accountId` from JWT for USER) |
| `PATCH`  | `/animals/:id`    | owner / admin | `UpdateAnimalDto`  | `200 Animal`                  | `400`, `401`, `403`, `404`| Partially update an animal                           |
| `DELETE` | `/animals/:id`    | owner / admin | _None_             | `204`                         | `400`, `401`, `403`, `404`| Delete an animal                                      |
| `GET`    | `/accounts`       | public        | _None_             | `200 Account[]`               | -                        | List shelters (never includes `password`)             |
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

### `GET /animals` query parameters (all optional)

| Param        | Type   | Example             | Meaning                                                   |
| :----------- | :----- | :------------------ | :-------------------------------------------------------- |
| `q`          | string | `?q=beagle`         | Case-insensitive match on name, description, species, tag |
| `speciesId`  | int    | `?speciesId=1`      | Only this species                                         |
| `status`     | string | `?status=available` | `available`, `pending`, or `adopted`                      |
| `categoryId` | int    | `?categoryId=4`     | Only animals carrying this tag                            |
| `accountId`  | int    | `?accountId=1`      | Only animals of this shelter                              |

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
| `400`  | DTO validation failed, unknown property sent, non-numeric `:id`, bad foreign key |
| `401`  | Missing, invalid, or expired Bearer JWT / invalid login credentials             |
| `403`  | Valid token, but wrong role (e.g. non-`ADMIN`), non-owner, or banned account    |
| `404`  | Record with that `:id` does not exist                                           |
| `409`  | Unique value already used (e.g. duplicate account email, tag name)              |
| `500`  | Unexpected server error (details are never leaked)                              |
