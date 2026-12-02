# Paw Finder API Contract

Base URL: `http://localhost:3000` · Swagger UI: `http://localhost:3000/api/docs`

> Authentication/roles arrive in Milestone 3. For M2, every endpoint is open (`anyone`).

## Endpoints

| Method   | Path              | Who can call | Request body      | Success          | Errors                | Description                                     |
| :------- | :---------------- | :----------- | :---------------- | :--------------- | :-------------------- | :---------------------------------------------- |
| `GET`    | `/animals`        | anyone       | _None_            | `200 Animal[]`   | `400`                 | List animals; supports filters (see below)      |
| `GET`    | `/animals/:id`    | anyone       | _None_            | `200 Animal`     | `400`, `404`          | Get one animal with species, tags, shelter      |
| `POST`   | `/animals`        | anyone       | `CreateAnimalDto` | `201 Animal`     | `400`                 | Create an animal listing                        |
| `PATCH`  | `/animals/:id`    | anyone       | `UpdateAnimalDto` | `200 Animal`     | `400`, `404`          | Partially update an animal                      |
| `DELETE` | `/animals/:id`    | anyone       | _None_            | `204`            | `400`, `404`          | Delete an animal                                |
| `GET`    | `/accounts`       | anyone       | _None_            | `200 Account[]`  | -                     | List shelters (never includes `password`)       |
| `GET`    | `/accounts/:id`   | anyone       | _None_            | `200 Account`    | `400`, `404`          | Get one shelter with its animals                |
| `POST`   | `/accounts`       | anyone       | `CreateAccountDto`| `201 Account`    | `400`, `409`          | Register a shelter (email must be unique)       |
| `PATCH`  | `/accounts/:id`   | anyone       | `UpdateAccountDto`| `200 Account`    | `400`, `404`, `409`   | Partially update a shelter                      |
| `DELETE` | `/accounts/:id`   | anyone       | _None_            | `204`            | `400`, `404`          | Delete a shelter (cascades to its animals)      |
| `GET`    | `/categories`     | anyone       | _None_            | `200 Category[]` | -                     | List tags                                       |
| `GET`    | `/categories/:id` | anyone       | _None_            | `200 Category`   | `400`, `404`          | Get one tag                                     |
| `POST`   | `/categories`     | anyone       | `CreateCategoryDto`| `201 Category`  | `400`, `409`          | Create a tag (name must be unique)              |
| `PATCH`  | `/categories/:id` | anyone       | `UpdateCategoryDto`| `200 Category`  | `400`, `404`, `409`   | Rename a tag                                    |
| `DELETE` | `/categories/:id` | anyone       | _None_            | `204`            | `400`, `404`          | Delete a tag                                    |
| `GET`    | `/species`        | anyone       | _None_            | `200 Species[]`  | -                     | List species (lookup)                           |
| `GET`    | `/species/:id`    | anyone       | _None_            | `200 Species`    | `400`, `404`          | Get one species                                 |

### `GET /animals` query parameters (all optional)

| Param        | Type   | Example            | Meaning                                              |
| :----------- | :----- | :----------------- | :--------------------------------------------------- |
| `q`          | string | `?q=beagle`        | Case-insensitive match on name, description, species, tag |
| `speciesId`  | int    | `?speciesId=1`     | Only this species                                    |
| `status`     | string | `?status=available`| `available`, `pending`, or `adopted`                 |
| `categoryId` | int    | `?categoryId=4`    | Only animals carrying this tag                       |
| `accountId`  | int    | `?accountId=1`     | Only animals of this shelter                         |

## Error Format (all endpoints)

```json
{
  "statusCode": 400,
  "message": ["Birth date must be a valid ISO date string (YYYY-MM-DD)"],
  "error": "Bad Request"
}
```

| Status | When                                                                  |
| :----- | :-------------------------------------------------------------------- |
| `400`  | DTO validation failed, unknown property sent, non-numeric `:id`, bad foreign key |
| `404`  | Record with that `:id` does not exist                                 |
| `409`  | Unique value already used (e.g. duplicate account email, tag name)    |
| `500`  | Unexpected server error (details are never leaked)                    |
