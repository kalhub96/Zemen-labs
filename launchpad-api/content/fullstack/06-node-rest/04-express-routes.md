---
title: Express routes
minutes: 35
---
Express is the most popular web framework for Node. It handles routing, reading requests and sending responses with far less code than `node:http`. In this lesson you will install Express 5, write routes, read route parameters and query strings, send different responses and set up auto restart.

## Install and first app

Start a project and install Express:

```bash
mkdir events-api
cd events-api
npm init -y
npm install express
```

Add `"type": "module"` to `package.json`, then create `app.js`:

```js
import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("Events API is running");
});

app.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
});
```

```bash
node app.js
```

```text
Listening on http://localhost:3000
```

Line by line:

- `express()` creates the application object, called `app` by habit.
- `app.get(path, handler)` says: when a `GET` request arrives for this path, run this function.
- `req` is the request and `res` is the response. Both are the Node objects from lesson 3 with extra helpers.
- `res.send` sends text, HTML, or an object, and sets the right `Content-Type`.
- `app.listen(port, callback)` starts the server.

> Note: In Express 5 the `listen` callback receives an error argument if the port cannot be opened, for example when it is already used. Express 4 ignored that case.

### Auto restart while you work

Change `package.json` scripts so the server restarts on every save:

```json
{
  "scripts": {
    "start": "node app.js",
    "dev": "node --watch --env-file=.env app.js"
  }
}
```

Then run `npm run dev`. If you have no `.env` file yet, create an empty one or Node will complain `node: .env: not found`. The older tool `nodemon` does the same job: `npx nodemon app.js`. Node's own `--watch` needs no install.

## Routes

A **route** is a method, a path and a handler. Express has one function per method.

```js
const events = [
  { id: 1, title: "Intro to Git", room: "Lab 2" },
  { id: 2, title: "React night", room: "Hall A" },
];

app.get("/events", (req, res) => {
  res.json(events);
});

app.post("/events", (req, res) => {
  res.status(201).json({ message: "Create an event" });
});

app.put("/events/1", (req, res) => {
  res.json({ message: "Replace event 1" });
});

app.delete("/events/1", (req, res) => {
  res.status(204).end();
});
```

Test the first one:

```bash
curl http://localhost:3000/events
```

```text
[{"id":1,"title":"Intro to Git","room":"Lab 2"},{"id":2,"title":"React night","room":"Hall A"}]
```

Express matches routes from top to bottom and runs the first one that matches the method and path. `app.all(path, handler)` matches every method.

### Sending responses

These are the response helpers you will use every day:

- `res.send(data)`: text, HTML, Buffer or an object.
- `res.json(data)`: JSON with `Content-Type: application/json`. Use this for APIs.
- `res.status(code)`: set the status code. It returns `res`, so you can chain: `res.status(404).json({...})`.
- `res.sendStatus(code)`: set the status and send its standard text, for example `res.sendStatus(404)` sends `Not Found`.
- `res.end()`: finish with no body.
- `res.redirect(url)`: send a redirect.
- `res.set(name, value)`: set a header.
- `res.sendFile(path)`: send a file. The path must be absolute.

A handler must send exactly one response. After `res.json(...)` the request is finished.

## Route parameters

A **route parameter** is a changing part of the path, written with a colon.

```js
app.get("/events/:id", (req, res) => {
  const id = Number(req.params.id);
  const event = events.find((e) => e.id === id);

  if (!event) {
    return res.status(404).json({ error: "Event not found" });
  }
  res.json(event);
});
```

```bash
curl http://localhost:3000/events/2
curl -i http://localhost:3000/events/99
```

```text
{"id":2,"title":"React night","room":"Hall A"}
HTTP/1.1 404 Not Found
...
{"error":"Event not found"}
```

Points to notice:

- `:id` becomes `req.params.id`. It is always a **string**, so we convert with `Number(...)`.
- `return res.status(404)...` ends the handler. Without `return` the code would continue and try to send a second response.
- Several parameters work too: `/events/:eventId/guests/:guestId` gives `req.params.eventId` and `req.params.guestId`.

### Optional and wildcard parts in Express 5

Express 5 changed some path syntax. If you read older tutorials, watch for these.

- Optional part: use braces. `/events{/:id}` matches `/events` and `/events/5`.
- Wildcard: it must be named. `/files/*path` gives `req.params.path` as an array of segments. The old `/files/*` is an error in Express 5.
- The pattern characters `?`, `+`, `*` and `()` inside a path no longer work as before.

### The 404 handler

If no route matches, Express sends its own HTML page `Cannot GET /xyz`. For an API, answer with JSON. Put this after all your routes:

```js
app.use((req, res) => {
  res.status(404).json({ error: `Cannot ${req.method} ${req.path}` });
});
```

`app.use` without a path runs for every request that reached it. We study it fully in lesson 5.

## Query strings

A **query string** follows `?` in the URL. Use it for filtering, sorting and paging, not for choosing a single item.

```js
app.get("/events", (req, res) => {
  const { room, limit } = req.query;
  let result = events;

  if (room) {
    result = result.filter((e) => e.room === room);
  }
  if (limit) {
    result = result.slice(0, Number(limit));
  }
  res.json(result);
});
```

```bash
curl "http://localhost:3000/events?room=Hall%20A&limit=1"
```

```text
[{"id":2,"title":"React night","room":"Hall A"}]
```

`req.query` is an object made from the query string. Every value is a string. Put quotes around the whole URL in the terminal, because `&` has a special meaning in the shell. `%20` is an encoded space.

What if a name appears twice? `?tag=a&tag=b` gives `{ tag: ["a", "b"] }`, an array. Check the type if you expect one string.

> Tip: Use params to say which resource (`/events/2`). Use query to say how to list resources (`?room=Hall A&limit=10`).

## Splitting routes into a Router

One big file gets messy. A **Router** is a small group of routes that you mount on a path. Create `routes/events.js`:

```js
import { Router } from "express";

const router = Router();
const events = [{ id: 1, title: "Intro to Git", room: "Lab 2" }];

router.get("/", (req, res) => {
  res.json(events);
});

router.get("/:id", (req, res) => {
  const event = events.find((e) => e.id === Number(req.params.id));
  if (!event) return res.status(404).json({ error: "Event not found" });
  res.json(event);
});

export default router;
```

In `app.js`:

```js
import eventsRouter from "./routes/events.js";

app.use("/events", eventsRouter);
```

Inside the router, `"/"` means `/events` and `"/:id"` means `/events/:id`. The prefix is added by `app.use`.

## Common mistakes

1. Two responses from one handler: `Error [ERR_HTTP_HEADERS_SENT]: Cannot set headers after they are sent to the client`. Use `return` before `res.json` in early exits.
2. Comparing a string id with a number: `events.find((e) => e.id === req.params.id)` finds nothing because `1 !== "1"`. Convert with `Number`.
3. Old wildcard syntax: `TypeError: Missing parameter name at index 8: /files/*`. Name it: `/files/*path`.
4. Putting the 404 handler before the routes. Every request then gets 404. Order matters, routes first.
5. Forgetting that the handler never answers: the request hangs. Every path through the function must send a response.

## Try it

Build the Events API on your machine.

1. Put the `events` array and the routes `GET /events`, `GET /events/:id` in `app.js`.
2. Add `?room=` filtering to the list.
3. Add the JSON 404 handler at the end.

Check:

```bash
curl http://localhost:3000/events/1
curl -i http://localhost:3000/nothing
```

```text
{"id":1,"title":"Intro to Git","room":"Lab 2"}
HTTP/1.1 404 Not Found
...
{"error":"Cannot GET /nothing"}
```

## Exercises

1. Add `GET /health` that returns `{"status":"ok"}`.
2. Add `GET /events/:id/title` that returns only the title as plain text, or 404.
3. Move the events routes into a Router file, then add `GET /events?search=git` that matches titles case insensitively.

## Quick check

- Where do you find `:id` from `/events/:id`? Answer: In `req.params.id`, and it is a string.
- What does `res.status(201).json(x)` do? Answer: Sets status 201 and sends `x` as JSON.
- Which is for filtering a list, params or query? Answer: The query string.

## Recap

- `express()` creates an app, `app.get`, `app.post` and the others define routes, and `app.listen` starts the server.
- `res.json` and `res.status` are the main response tools.
- `req.params` holds path parts and `req.query` holds the query string. Both are strings.
- Routes match top to bottom, so put a JSON 404 handler last.
- Use a `Router` to split a big app into files, and `node --watch` for auto restart.
