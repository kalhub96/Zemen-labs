---
title: REST API design
minutes: 40
---
REST is a set of habits for designing web APIs so that other developers can guess how they work. In this lesson you will learn resources, URL rules, the five methods, the right status codes and response shapes, then build a complete Events API that keeps data in memory.

## What REST means

**API** means Application Programming Interface: a way for one program to talk to another. A **REST API** uses HTTP, treats everything as a **resource** and uses the HTTP method to say the action.

A resource is a thing your app is about: an event, a student, a user, an order. Each resource has:

- A collection URL: `/events` (all events).
- An item URL: `/events/7` (event number 7).

The URL names the thing. The method says what to do with it. Compare:

```text
Bad:   POST /createEvent
Bad:   GET  /deleteEvent?id=7
Good:  POST   /events
Good:  DELETE /events/7
```

### URL rules

- Use nouns, not verbs: `/events`, not `/getEvents`.
- Use plural names: `/events`, `/students`.
- Use lower case and hyphens: `/event-types`.
- Nest only when one thing belongs to another: `/events/7/guests`. Do not nest deeper than two levels.
- Use the query string for filter, sort and page: `/events?room=Lab%202&sort=date&page=2`.

## The five methods

For the resource `events`:

- `GET /events`: list events. Status 200.
- `GET /events/7`: read one. 200, or 404 if it does not exist.
- `POST /events`: create one from the body. 201 and the new item.
- `PUT /events/7`: replace event 7 with the full body. 200 or 204.
- `PATCH /events/7`: change only the fields in the body. 200.
- `DELETE /events/7`: remove it. 204 with no body.

Two words you will meet:

- **Safe**: does not change data (`GET`).
- **Idempotent**: doing it twice has the same result as once (`GET`, `PUT`, `DELETE`). `POST` is not idempotent: posting twice creates two events.

> Note: PUT replaces the whole item. If the client leaves out a field, that field is gone. PATCH touches only what is sent. Many small APIs implement just PATCH. Learn both.

## Status codes to use

- `200 OK`: success with a body.
- `201 Created`: after `POST`. Add a `Location` header with the new URL if you can.
- `204 No Content`: success with no body, common after `DELETE`.
- `400 Bad Request`: the request is malformed, like broken JSON.
- `401 Unauthorized`: not logged in.
- `403 Forbidden`: logged in but not allowed.
- `404 Not Found`: no such resource.
- `409 Conflict`: clashes with existing data, like a duplicate email.
- `422 Unprocessable Content`: well formed but the values are not valid. Lesson 7 covers this.
- `429 Too Many Requests`: rate limit hit.
- `500 Internal Server Error`: a bug on the server.

## Response shapes

Be consistent. Success returns the data. Errors return one shape every time:

```json
{ "error": "Event not found" }
```

Later you will add details for validation errors. A client developer then writes one error handler, not ten.

## Build the Events API

Create `app.js`. The data lives in an array, so it resets whenever the server restarts. In lesson 8 we move it to MongoDB.

```js
import express from "express";

const app = express();
app.use(express.json());

let events = [
  { id: 1, title: "Intro to Git", room: "Lab 2", seats: 30 },
  { id: 2, title: "React night", room: "Hall A", seats: 80 },
];
let nextId = 3;

function findEvent(id) {
  return events.find((e) => e.id === Number(id));
}
```

`nextId` gives each new event a unique number. We use `let` because we change it. We do not use `events.length + 1`, because after a delete that could repeat an id.

### GET list and GET one

```js
app.get("/events", (req, res) => {
  const { room } = req.query;
  const result = room ? events.filter((e) => e.room === room) : events;
  res.json(result);
});

app.get("/events/:id", (req, res) => {
  const event = findEvent(req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found" });
  res.json(event);
});
```

### POST

```js
app.post("/events", (req, res) => {
  const { title, room, seats } = req.body;

  if (typeof title !== "string" || title.trim() === "") {
    return res.status(400).json({ error: "title is required" });
  }

  const event = { id: nextId++, title: title.trim(), room: room ?? "TBA", seats: seats ?? 0 };
  events.push(event);

  res.status(201).location(`/events/${event.id}`).json(event);
});
```

`nextId++` uses the value and then adds one. `room ?? "TBA"` uses the default only when `room` is `null` or `undefined`. `.location()` sets the `Location` header.

### PUT

```js
app.put("/events/:id", (req, res) => {
  const event = findEvent(req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found" });

  const { title, room, seats } = req.body;
  if (typeof title !== "string" || typeof room !== "string" || typeof seats !== "number") {
    return res.status(400).json({ error: "title, room and seats are all required" });
  }

  event.title = title;
  event.room = room;
  event.seats = seats;
  res.json(event);
});
```

PUT needs all fields, because it replaces the whole item.

### PATCH

```js
app.patch("/events/:id", (req, res) => {
  const event = findEvent(req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found" });

  const allowed = ["title", "room", "seats"];
  for (const key of allowed) {
    if (key in req.body) event[key] = req.body[key];
  }
  res.json(event);
});
```

The `allowed` list matters. Without it a client could send `{"id": 99}` and change fields it should not touch.

### DELETE

```js
app.delete("/events/:id", (req, res) => {
  const event = findEvent(req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found" });

  events = events.filter((e) => e.id !== event.id);
  res.status(204).end();
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(3000, () => console.log("http://localhost:3000"));
```

## Testing with curl

```bash
curl -i -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Hackathon","room":"Hall B","seats":120}'
```

```text
HTTP/1.1 201 Created
Location: /events/3
...
{"id":3,"title":"Hackathon","room":"Hall B","seats":120}
```

```bash
curl -X PATCH http://localhost:3000/events/3 \
  -H "Content-Type: application/json" \
  -d '{"seats":150}'
```

```text
{"id":3,"title":"Hackathon","room":"Hall B","seats":150}
```

```bash
curl -i -X DELETE http://localhost:3000/events/3
curl -i http://localhost:3000/events/3
```

```text
HTTP/1.1 204 No Content
...
HTTP/1.1 404 Not Found
...
{"error":"Event not found"}
```

> Tip: Use a tool like Postman, Bruno or the VS Code extension Thunder Client if you prefer clicking to typing curl.

## Designing good APIs

- Never return secrets, such as password hashes.
- Plan for paging: `GET /events?page=2&limit=10` so a list never returns a million rows.
- Version it when you must break clients: `/api/v1/events`.
- Use `/api` as a prefix so API routes do not clash with a front end: mount with `app.use("/api/events", router)`.
- Document each route: method, URL, body, responses.

## Common mistakes

1. Verbs in URLs, like `POST /events/delete`. Use `DELETE /events/7`.
2. Always answering 200, even for errors. Clients then cannot tell success from failure. Use proper codes.
3. Sending a body with 204. The body is dropped. Use 200 if you want to send data.
4. Using `events.length + 1` for ids. After a delete the next id repeats an old one. Keep a counter.
5. Using `PUT` as if it were `PATCH`: a client sends one field and loses the rest. Pick the right method.

## Try it

Extend the Events API.

1. Add `GET /events?search=git` that matches titles ignoring case.
2. Add `POST /events/:id/registrations` that lowers `seats` by one, and returns 409 with `{"error":"Event is full"}` when seats are 0.
3. Test with curl: register until the event is full.

Expected final response on a full event:

```text
HTTP/1.1 409 Conflict
...
{"error":"Event is full"}
```

## Exercises

1. Convert the routes into a `Router` mounted at `/api/events` and update the curl commands.
2. Add paging: `?page=1&limit=5` returns the right slice and a header `x-total-count`.
3. Design (on paper) the routes for a student club: members, events and attendance. List method, URL and status codes for each.

## Quick check

- Which method creates a resource and what status do you return? Answer: `POST`, with 201.
- What is the difference between PUT and PATCH? Answer: PUT replaces the whole resource. PATCH changes only the fields sent.
- Why use plural nouns in URLs? Answer: The URL names a collection, and the method says the action, so `/events` works for list and create.

## Recap

- A REST API names resources with nouns and uses methods for actions.
- `GET` reads, `POST` creates, `PUT` replaces, `PATCH` updates part, `DELETE` removes.
- Return the right status: 200, 201, 204, 400, 401, 403, 404, 409, 422, 500.
- Keep one error shape, and whitelist the fields a client may change.
- An in memory array is enough to learn the design. A database comes next.
