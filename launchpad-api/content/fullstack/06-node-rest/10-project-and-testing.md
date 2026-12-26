---
title: Project, testing and deployment
minutes: 45
---
Now you put everything together: a clean project structure, a CRUD API with users and login, a manual check with curl, automated tests with vitest and supertest, environment variables and a deployment checklist. After this lesson you can finish a back end that you can show to others.

## Project structure

Small files with one job each are easier to read and test:

```text
events-api/
  src/
    app.js            builds the Express app, no listen
    server.js         connects to MongoDB and listens
    config.js         reads and checks environment variables
    db.js             connectDb, getDb, closeDb
    errors.js         HttpError class
    middleware/       validate.js (validateBody), auth.js (requireAuth)
    auth/             password.js, sessions.js (createSession)
    routes/           auth.js, events.js
  test/               auth.test.js, events.test.js
  .env                secrets, never in Git
  .env.example        names only, in Git
  package.json
```

Key idea: `app.js` exports the app, `server.js` starts it. Tests import `app.js` and open no port.

### package.json

```json
{
  "name": "events-api",
  "type": "module",
  "scripts": {
    "start": "node --env-file=.env src/server.js",
    "dev": "node --watch --env-file=.env src/server.js",
    "test": "vitest run"
  },
  "engines": { "node": ">=22" }
}
```

- `"type": "module"` allows `import` in `.js` files.
- `--watch` restarts Node on file changes.

Install everything:

```bash
npm install express mongodb zod cookie-parser express-rate-limit
npm install -D vitest supertest
```

`-D` means a development dependency, not needed in production.

## Environment variables

An **environment variable** is a setting outside your code, so the same code runs on your laptop and on a server with different values.

`.env` (not in Git):

```text
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017
DB_NAME=events
PEPPER=change-me-to-a-long-random-text
```

Also commit a `.env.example` with the same names and empty values, and put `.env` and `node_modules` in `.gitignore`.

Check settings with zod when the app starts. `config.js`:

```js
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  MONGODB_URI: z.string().min(1),
  DB_NAME: z.string().min(1),
  PEPPER: z.string().min(16),
});

export const config = schema.parse(process.env);
```

If `MONGODB_URI` is missing, the app stops with a `ZodError` that names it.

## The assembled app

`app.js` joins the pieces from lessons 5 to 9:

```js
import express from "express";
import cookieParser from "cookie-parser";
import { router as authRouter } from "./routes/auth.js";
import { router as eventsRouter } from "./routes/events.js";
import { HttpError } from "./errors.js";

export const app = express();

app.set("trust proxy", 1);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/events", eventsRouter);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));

app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Body is not valid JSON" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});
```

Order matters: parsers, routes, the 404 catcher, then the error handler last. Hosts call `/health` to see if the app is alive.

`server.js`:

```js
import { app } from "./app.js";
import { config } from "./config.js";
import { connectDb } from "./db.js";

await connectDb(config.MONGODB_URI, config.DB_NAME);
app.listen(config.PORT, () => console.log(`Listening on ${config.PORT}`));
```

`connectDb` also creates the unique index on `users.email` and the TTL index on `sessions.expiresAt`.

## Try the API with curl

Start with `npm run dev`. The file `jar.txt` stores the cookie.

```bash
curl -X POST localhost:3000/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Ruth","email":"ruth@example.com","password":"coffee-2026"}'
curl -c jar.txt -X POST localhost:3000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"ruth@example.com","password":"coffee-2026"}'
curl -b jar.txt -X POST localhost:3000/api/events -H "Content-Type: application/json" \
  -d '{"title":"Intro to Git","room":"Lab 2","seats":30}'
```

```text
{"id":"665f2a10c3d4e5f600112233","name":"Ruth","email":"ruth@example.com"}
{"id":"665f2a10c3d4e5f600112233","name":"Ruth"}
{"title":"Intro to Git","room":"Lab 2","seats":30,"ownerId":"665f2a10...","_id":"665f2b00..."}
```

Now check the failure cases:

```bash
curl -i -X POST localhost:3000/api/events -H "Content-Type: application/json" -d '{"title":"Hi"}'
```

```text
HTTP/1.1 401 Unauthorized
{"error":"Please log in"}
```

There is no cookie, so `requireAuth` stops the request before validation runs. With `-b jar.txt` you would get a 422.

## Automated tests

A **test** is code that calls your code and checks the result. After a change, you run all tests in seconds and see what broke.

- **vitest** is the test runner. It finds files ending in `.test.js` and runs them.
- **supertest** sends HTTP requests straight into your Express app, with no open port.

### A first test

Use a separate database for tests. Add `vitest.config.js`:

```js
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      NODE_ENV: "test",
      MONGODB_URI: "mongodb://localhost:27017",
      DB_NAME: "events_test",
      PEPPER: "test-pepper-test-pepper",
    },
    fileParallelism: false,
  },
});
```

`fileParallelism: false` runs test files one by one, because they share a database.

`test/auth.test.js`:

```js
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { connectDb, getDb, closeDb } from "../src/db.js";

beforeAll(() => connectDb(process.env.MONGODB_URI, process.env.DB_NAME));
afterAll(() => closeDb());
beforeEach(async () => {
  await getDb().collection("users").deleteMany({});
  await getDb().collection("sessions").deleteMany({});
});

const user = { name: "Ruth", email: "ruth@example.com", password: "coffee-2026" };

describe("auth", () => {
  it("registers a user and hides the hash", async () => {
    const res = await request(app).post("/api/auth/register").send(user);
    expect(res.status).toBe(201);
    expect(res.body.email).toBe("ruth@example.com");
    expect(res.body.passwordHash).toBeUndefined();
  });

  it("rejects a duplicate email with 409", async () => {
    await request(app).post("/api/auth/register").send(user);
    const res = await request(app).post("/api/auth/register").send(user);
    expect(res.status).toBe(409);
  });
});
```

- `describe` groups tests. `it` is one test.
- `beforeAll` and `afterAll` run once, `beforeEach` before every test. Here it empties the collections.
- `request(app).post(url).send(body)` sends JSON and returns `res` with `status`, `body` and `headers`.
- `expect(a).toBe(b)` checks equal values. `toBeUndefined()` checks that something is missing.

Run:

```bash
npm test
```

```text
 ✓ test/auth.test.js (2 tests) 310ms
   ✓ auth > registers a user and hides the hash
   ✓ auth > rejects a duplicate email with 409

 Test Files  1 passed (1)
      Tests  2 passed (2)
```

### Testing a logged in user

An **agent** from `request.agent(app)` keeps cookies like a browser.

```js
it("creates an event only when logged in", async () => {
  await request(app).post("/api/auth/register").send(user);
  const event = { title: "Intro to Git", room: "Lab 2", seats: 30 };

  expect((await request(app).post("/api/events").send(event)).status).toBe(401);

  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: user.email, password: user.password });

  const created = await agent.post("/api/events").send(event);
  expect(created.status).toBe(201);
  expect(created.body.title).toBe("Intro to Git");

});
```

When a test fails, vitest shows what it expected and what it got:

```text
 FAIL  test/auth.test.js > auth > rejects a duplicate email with 409
AssertionError: expected 201 to be 409
```

The second register returned 201, so the unique index is missing.

> Tip: Test failures as much as successes: wrong password, bad body, bad id.

## Deployment checklist

Before you put the API on a host such as Render, Railway or a VPS, go through this list:

- Settings are read from environment variables, and `.env` is not in Git.
- The database is Atlas or another hosted MongoDB, and the host's IP is allowed in Network Access.
- `NODE_ENV=production`, so cookies are `secure` and error messages stay short.
- The site uses HTTPS. Most hosts give it for free.
- `app.set("trust proxy", 1)` is set, so rate limits see real client addresses.
- Secrets such as the pepper are long and random.
- Rate limits are on `/login`.
- CORS allows only your front end origin if you use cookies.
- `PORT` comes from the environment and the start command is `npm start`.
- Logs show errors but never passwords or tokens.
- `npm test` passes.

> Warning: A secret committed to Git stays in history. Replace it at the source, for example reset the Atlas password.

## Common mistakes

1. Calling `app.listen` inside `app.js`. Tests then fail with `Error: listen EADDRINUSE: address already in use :::3000`. Keep `listen` only in `server.js`.
2. Tests that depend on each other. Clean the data in `beforeEach`.
3. Running tests against your real database. Use a separate `DB_NAME`.
4. Forgetting `await` on `request(app)...`. The test ends before the answer and passes by accident.

## Try it

1. Build the structure above from your lesson 8 and 9 code.
2. Run the curl sequence: register, login, create.
3. Write the three tests: register, duplicate email, and the logged in event creation.
4. Run `npm test` until all pass.

## Exercises

1. Add tests: wrong password gives 401, invalid event body gives 422, unknown id gives 404.
2. Add a test that user B cannot delete user A's event.
3. Write a README with setup steps, environment variables and every route with method, URL, body and status codes.

## Quick check

- Why is `listen` kept out of `app.js`? Answer: So tests can import the app and send requests without opening a real port.
- What does `request.agent(app)` do? Answer: It keeps cookies between requests, so you can test a logged in user.
- Why use a separate database for tests? Answer: Tests delete data, and they must never touch real data.

## Recap

- Split the project into `app.js`, `server.js`, routes, middleware and helpers. Check settings once in `config.js`.
- Keep secrets in `.env`, commit `.env.example`, and never commit the real file.
- Try routes by hand with curl, then lock the behavior in with vitest and supertest tests.
- Use a test database, clean it before each test and test failures as well as successes.
- Deploy with a checklist: HTTPS, hosted database, production mode, rate limits, safe logs and passing tests.
