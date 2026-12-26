---
title: Validation with zod and error handling
minutes: 40
---
Clients send wrong data all the time: missing fields, numbers as text, or attacks. A good API checks every input and answers with clear errors. In this lesson you will validate bodies, params and queries with zod, choose between 400 and 422, write error middleware and understand how Express 5 handles errors in async code.

## Why validate

Look at the PATCH route from lesson 6. If a client sends `{"seats": "many"}`, our code stores the text. Later your math breaks and the bug appears far from its cause.

**Validation** means checking that input has the right shape before you use it. Rules:

- The server must validate. Checks in the browser are only for comfort, because anyone can call your API with curl.
- Validate everything that comes from outside: body, params, query and headers.
- Return all problems at once with a clear message.

## zod basics

Zod is a library that describes the shape of data as a **schema** and checks values against it. This course uses zod 4. Install it:

```bash
npm install zod
```

```js
import { z } from "zod";

const eventSchema = z.object({
  title: z.string().trim().min(3).max(80),
  room: z.string().default("TBA"),
  seats: z.number().int().min(0),
});

const result = eventSchema.safeParse({ title: "Intro to Git", seats: 30 });
console.log(result.success);
console.log(result.data);
```

```text
true
{ title: 'Intro to Git', room: 'TBA', seats: 30 }
```

Notes:

- `z.object({...})` describes an object. Each key has its own rule.
- `.safeParse(value)` never throws. It returns `{ success: true, data }` or `{ success: false, error }`.
- `.parse(value)` throws a `ZodError` instead.
- `data` is the cleaned result: text trimmed, defaults filled in, and unknown keys removed.

### Seeing errors

```js
const bad = eventSchema.safeParse({ title: "Hi", seats: "many" });
console.log(bad.success);
console.log(bad.error.issues);
```

```text
false
[
  {
    origin: 'string',
    code: 'too_small',
    minimum: 3,
    inclusive: true,
    path: [ 'title' ],
    message: 'Too small: expected string to have >=3 characters'
  },
  {
    expected: 'number',
    code: 'invalid_type',
    path: [ 'seats' ],
    message: 'Invalid input: expected number, received string'
  }
]
```

Each issue has a `path` (which field), a `code` and a `message`. You can write your own message:

```js
z.string().min(3, "Title must have at least 3 letters");
```

For a shorter form grouped by field:

```js
console.log(z.flattenError(bad.error).fieldErrors);
```

```text
{
  title: [ 'Too small: expected string to have >=3 characters' ],
  seats: [ 'Invalid input: expected number, received string' ]
}
```

### Common schema types

- `z.string()`, `z.number()`, `z.boolean()`.
- `z.email()`: a valid looking email address.
- `z.enum(["open", "closed"])`: one of a fixed list.
- `z.array(z.string())`: a list of text.
- `.min(n)`, `.max(n)`: length for text and arrays, size for numbers.
- `.int()`, `.positive()`: number rules.
- `.optional()`: the key may be missing.
- `.default(value)`: use this when missing.
- `.trim()`, `.toLowerCase()`: clean text.
- `.partial()`: make every key of an object optional. Perfect for PATCH.
- `z.coerce.number()`: convert text to a number first. Perfect for params and query strings.

### Reusing the schema type

```js
const patchSchema = eventSchema.partial();
console.log(patchSchema.safeParse({ seats: 40 }).success);
```

```text
true
```

## 400 or 422

Both mean the client made a mistake. A common rule:

- `400 Bad Request`: the request could not be understood: broken JSON, wrong content type.
- `422 Unprocessable Content`: the JSON is fine but its values break the rules: a title that is too short.

Some teams use 400 for both. Pick one rule, write it down, and keep it everywhere. This course uses 422 for failed validation.

## A validation middleware

Instead of repeating `safeParse` in every route, write a function that makes a middleware from a schema.

```js
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(422).json({
        error: "Validation failed",
        details: z.flattenError(result.error).fieldErrors,
      });
    }
    req.body = result.data;
    next();
  };
}
```

Use it on routes:

```js
app.post("/events", validateBody(eventSchema), (req, res) => {
  const event = { id: nextId++, ...req.body };
  events.push(event);
  res.status(201).json(event);
});

app.patch("/events/:id", validateBody(eventSchema.partial()), (req, res) => {
  // req.body is clean and may hold only some keys
});
```

Test:

```bash
curl -i -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Hi","seats":-5}'
```

```text
HTTP/1.1 422 Unprocessable Entity
...
{"error":"Validation failed","details":{"title":["Too small: expected string to have >=3 characters"],"seats":["Too small: expected number to be >=0"]}}
```

(The status text printed by Node is `Unprocessable Entity`. The code 422 is what counts.)

Because `req.body = result.data`, the route only sees clean values and no unknown keys. A client cannot sneak in `isAdmin: true`.

### Validating params and query

Params and query are strings. Coerce them.

```js
const idSchema = z.coerce.number().int().positive();

app.get("/events/:id", (req, res) => {
  const parsed = idSchema.safeParse(req.params.id);
  if (!parsed.success) {
    return res.status(400).json({ error: "id must be a positive whole number" });
  }
  const event = events.find((e) => e.id === parsed.data);
  if (!event) return res.status(404).json({ error: "Event not found" });
  res.json(event);
});

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
```

`GET /events/abc` now gets a 400 and not a confusing 404.

## Error handling middleware

An **error handling middleware** has four parameters: `(err, req, res, next)`. Express knows it is an error handler because of the four. It goes after all routes.

```js
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});
```

When does it run? When a route or middleware throws, or calls `next(error)`.

```js
app.get("/crash", (req, res) => {
  throw new Error("Database is down");
});
```

```bash
curl -i http://localhost:3000/crash
```

```text
HTTP/1.1 500 Internal Server Error
...
{"error":"Something went wrong"}
```

The terminal shows the real error with a stack trace. The client sees only a safe message.

> Warning: Never send `err.message` or the stack to the client for 500 errors. It can reveal file paths, SQL or secrets.

### Async errors in Express 5

In Express 4 an error thrown inside an `async` handler was lost, and the request hung. You needed a wrapper or a package. **In Express 5 a rejected Promise or a throw in an async handler goes to the error handler automatically.**

```js
app.get("/read", async (req, res) => {
  const text = await readFile("missing.txt", "utf8");
  res.send(text);
});
```

The `ENOENT` error reaches the error middleware and the client gets 500. No `try` and `catch` is needed unless you want to handle the error yourself.

### Custom errors with status codes

Make one error class that carries a status code.

```js
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

app.get("/events/:id", (req, res) => {
  const event = events.find((e) => e.id === Number(req.params.id));
  if (!event) throw new HttpError(404, "Event not found");
  res.json(event);
});
```

Now one final handler understands every kind of error:

```js
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Body is not valid JSON" });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});
```

- `HttpError` carries our own status and message.
- Broken JSON from `express.json()` has `err.type === "entity.parse.failed"`. Now the earlier HTML page becomes a JSON message.
- Everything else is a bug, so it is logged and a generic 500 is sent.

> Tip: If headers were already sent, call `next(err)` instead of sending again. Express then closes the connection.

## Common mistakes

1. An error handler with three parameters. Express treats it as normal middleware and never calls it for errors. Always write `(err, req, res, next)`, even if `next` is unused.
2. Placing the error handler before the routes. It will not catch their errors. Put it last.
3. Trusting `req.body` after validation but using the original object. Use `result.data`.
4. Returning 200 with `{ "error": ... }`. Use the right status.
5. Leaking details: `res.status(500).json({ error: err.stack })`. Log it on the server, send a short message.
6. Forgetting `z.coerce` for params: `z.number().parse("5")` fails because `"5"` is a string.

## Try it

Add validation to your Events API.

1. Install zod and add `eventSchema` as above.
2. Add `validateBody` to `POST` and `PATCH`.
3. Add the final error handler with `HttpError` and the JSON parse case.
4. Send `{"title":"Hi"}` and `{"title": }`.

Expected:

```text
{"error":"Validation failed","details":{"title":["Too small: expected string to have >=3 characters"],"seats":["Invalid input: expected number, received undefined"]}}
{"error":"Body is not valid JSON"}
```

## Exercises

1. Add a schema for the user body: `name` (2 to 50 letters), `email` (valid) and `password` (at least 8 characters).
2. Add a `date` field to events that must be a string like `2026-03-14` (hint: `z.iso.date()`), and reject past dates with `.refine`.
3. Validate `?page` and `?limit` with `listQuery` and return the slice with `page` and `total` in the JSON.

## Quick check

- What is the difference between `parse` and `safeParse`? Answer: `parse` throws a ZodError on failure. `safeParse` returns an object with `success`.
- How many parameters make an Express middleware an error handler? Answer: Four: `(err, req, res, next)`.
- What happens to a throw inside an async route in Express 5? Answer: It is passed to the error handler automatically.

## Recap

- Always validate input on the server. Zod schemas describe the shape and give clean data.
- Use `safeParse`, send all issues, and keep one status rule: 400 for unreadable requests, 422 for invalid values.
- A validation middleware keeps routes short, and `req.body = result.data` gives clean input.
- Error middleware has four parameters and goes last. Express 5 sends async errors there on its own.
- Use a small `HttpError` class, log real errors, and send safe messages.
