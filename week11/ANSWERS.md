# Week 11 Practice — Explain It Answers

## 1. Why do `findMany` and `count` run in one transaction? What could go wrong if they did not?
Running `findMany` and `count` in one `$transaction` ensures both queries see the same snapshot of the database. Without it, another request could insert or delete an event between the two queries, so `total` would disagree with the returned `items` (for example, showing a page 2 that is actually empty or hiding a row that exists).

## 2. A client sends `sort=passwordHash`. What would happen without the `@IsIn` check?
Without `@IsIn(SORT_FIELDS)`, any string would be passed straight into Prisma's `orderBy: [{ [sort]: order }]`. That lets a client probe internal or unindexed columns (causing 500 errors or leaking column names/data order if a sensitive field existed on the model). Whitelisting the allowed fields rejects invalid values with `400 Bad Request`.

## 3. Name three ways to tell a file's type: the file name, the `Content-Type` header, the first bytes. Which can the client fake, and which does our API trust?
The client can easily fake both the **file name** (renaming `notes.txt` to `photo.png`) and the **`Content-Type` header** (sending `image/png` in the multipart request). Our API uses `ParseFilePipeBuilder` with `addFileTypeValidator`, which inspects the **first bytes (magic bytes)** of the uploaded file buffer to verify it is genuinely PNG, JPEG, or WebP.

## 4. Why does the request logger not log request bodies or the `Authorization` header?
Request bodies can contain secrets such as passwords, and the `Authorization` header carries the user's bearer JWT token. Logging either would leak credentials into log files, terminals, and monitoring systems, turning a log-read access issue into an account-takeover risk.

## 5. The search box waits 300 ms before it asks the server, and the store ignores out-of-date answers. Describe the bug each one prevents.
The 300 ms debounce prevents flooding the server with one API request per keystroke while the user is still typing. Ignoring out-of-date responses (via `latest`) prevents a race condition where a slower earlier request arrives *after* a faster newer request and overwrites the screen with stale search results.
