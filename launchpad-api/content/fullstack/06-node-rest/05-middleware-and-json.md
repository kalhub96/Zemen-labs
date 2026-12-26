---
title: Middleware and JSON bodies
minutes: 35
---
Middleware is the heart of Express. It is a function that sits between the request and your route and can read, change or stop the request. In this lesson you will read JSON bodies with `express.json()`, learn why order matters, write your own middleware for logging, and allow your React app to call your API with CORS.

## What middleware is

Think of a security desk at a university gate. Every visitor passes the guard before reaching a building. The guard may write the name in a book, check an ID, or send the person away. Middleware is that guard.

A middleware function has three parameters:

```js
function logger(req, res, next) {
  console.log(req.method, req.url);
  next();
}
```

- `req` and `res`: the same objects the routes get.
- `next`: a function. Calling `next()` passes the request to the next middleware or route.

If a middleware neither calls `next()` nor sends a response, the request hangs. A middleware that sends a response and does not call `next()` stops the chain.

### app.use

`app.use(fn)` registers middleware for every request:

```js
import express from "express";

const app = express();

app.use((req, res, next) => {
  console.log("A: before routes");
  next();
});

app.get("/hello", (req, res) => {
  console.log("B: route");
  res.send("Hello");
});

app.listen(3000);
```

After `curl http://localhost:3000/hello` the terminal shows:

```text
A: before routes
B: route
```

You can limit middleware to a path prefix: `app.use("/admin", checkAdmin)`. You can also attach it to one route: `app.get("/secret", checkAdmin, handler)`.

## Order matters

Express runs middleware and routes in the order you register them. Look at this:

```js
app.get("/ping", (req, res) => {
  res.send("pong");
});

app.use((req, res, next) => {
  console.log("never printed for /ping");
  next();
});
```

The route answers first and does not call `next()`, so the logger after it never runs for `/ping`. The rule:

1. Middleware that every request needs (logging, CORS, body parsing) goes first.
2. Routes go next.
3. The 404 handler and the error handler go last.

```text
logger -> cors -> express.json() -> routes -> 404 handler -> error handler
```

## Reading JSON bodies

When a client sends JSON in a `POST`, Express does not read it for you. Add the built in middleware `express.json()`. It reads the body, parses the JSON and puts the result on `req.body`.

```js
import express from "express";

const app = express();
app.use(express.json());

const events = [];

app.post("/events", (req, res) => {
  const { title, room } = req.body;
  const event = { id: events.length + 1, title, room };
  events.push(event);
  res.status(201).json(event);
});

app.listen(3000);
```

```bash
curl -i -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Intro to Git","room":"Lab 2"}'
```

```text
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8
...

{"id":1,"title":"Intro to Git","room":"Lab 2"}
```

`express.json()` only parses requests whose `Content-Type` is `application/json`. Without that header, `req.body` stays empty.

### Forgetting express.json()

Remove `app.use(express.json())` and send the same request. In Express 5 `req.body` is `undefined`, and the server answers 500 and logs:

```text
TypeError: Cannot destructure property 'title' of 'req.body' as it is undefined.
```

Add the middleware before the route and the error is gone.

### Invalid JSON

Send broken JSON:

```bash
curl -i -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{"title": }'
```

```text
HTTP/1.1 400 Bad Request
Content-Type: text/html; charset=utf-8
...
```

The server terminal prints the reason:

```text
SyntaxError: Unexpected token '}', "{"title": }" is not valid JSON
```

The parser answers 400 by itself, with an HTML error page. In lesson 7 you will turn this into a clean JSON message.

### Body size limit

By default `express.json()` accepts up to 100 kilobytes. Change it with an option: `express.json({ limit: "1mb" })`. A larger body gets status 413 (Payload Too Large).

### Other built in parsers

- `express.urlencoded({ extended: false })`: reads HTML form data (`name=Abel&age=20`).
- `express.static("public")`: serves files from a folder such as images and a built front end.
- `express.text()` and `express.raw()`: plain text and raw bytes.

> Warning: Never trust `req.body`. It is whatever the client sent. Lesson 7 shows how to validate it.

## Writing your own middleware

### A request logger

```js
function requestLogger(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    const ms = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });

  next();
}

app.use(requestLogger);
```

```text
GET /events 200 3ms
POST /events 201 1ms
GET /events/99 404 0ms
```

The logger starts a timer, asks to be told when the response is finished (`res.on("finish", ...)`), then calls `next()`. When the route has replied, the log line is printed with the final status code.

### Adding data to the request

Middleware can attach data that later handlers read. This pattern is how login works in lesson 9.

```js
function addRequestTime(req, res, next) {
  req.requestTime = new Date().toISOString();
  next();
}

app.use(addRequestTime);

app.get("/time", (req, res) => {
  res.json({ time: req.requestTime });
});
```

### Stopping a request

```js
function requireApiKey(req, res, next) {
  if (req.get("x-api-key") !== process.env.API_KEY) {
    return res.status(401).json({ error: "Missing or wrong API key" });
  }
  next();
}

app.use("/admin", requireApiKey);
```

`req.get(name)` reads a header. Here the middleware answers 401 and does not call `next()`, so the route never runs.

### Configurable middleware

When you want options, return a function from a function:

```js
function requireHeader(name) {
  return (req, res, next) => {
    if (!req.get(name)) {
      return res.status(400).json({ error: `Header ${name} is required` });
    }
    next();
  };
}

app.post("/events", requireHeader("content-type"), (req, res) => {
  res.status(201).json({ ok: true });
});
```

`express.json({ limit: "1mb" })` works in the same way.

## Logging with morgan

You can write a logger yourself, but many projects use the package `morgan`.

```bash
npm install morgan
```

```js
import morgan from "morgan";

app.use(morgan("dev"));
```

```text
GET /events 200 2.514 ms - 94
```

## CORS

Your React app runs at `http://localhost:5173`. Your API runs at `http://localhost:3000`. These are different **origins** (an origin is protocol plus host plus port). Browsers block a page from reading responses of another origin unless the server allows it. The rule is called CORS (Cross Origin Resource Sharing). The browser shows:

```text
Access to fetch at 'http://localhost:3000/events' from origin 'http://localhost:5173' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

The fix is on the server. Install the `cors` package:

```bash
npm install cors
```

```js
import cors from "cors";

app.use(cors({ origin: "http://localhost:5173" }));
```

Now every response carries `Access-Control-Allow-Origin: http://localhost:5173` and the browser lets your page read it.

- `cors()` with no options allows every origin. That is fine for a public read only API and risky otherwise.
- For a real site, set `origin` to your front end address. Take it from `process.env.CLIENT_URL`.
- For `POST` with JSON the browser first sends a preflight `OPTIONS` request. The `cors` package answers it for you.
- CORS protects browsers only. curl and servers ignore it.

## Common mistakes

1. `express.json()` registered after the routes. `req.body` is `undefined` inside them. Move it to the top.
2. Forgetting `next()`. The request hangs and curl waits forever. Call `next()` or send a response.
3. Calling `next()` and also sending a response. You get `ERR_HTTP_HEADERS_SENT`. Do one or the other, and use `return`.
4. Missing the `Content-Type: application/json` header in curl. `req.body` is `undefined`. Add `-H`.
5. Allowing every origin with credentials. Browsers reject `*` with cookies. Name the origin.

## Try it

Make a small app with this setup.

1. `express.json()`, then your `requestLogger`, then a `POST /echo` route that returns `req.body`.
2. Send `{"hello":"Abel"}` with curl.
3. Move `app.use(express.json())` below the route, restart, and send again.

Expected from step 2 and the log line:

```text
{"hello":"Abel"}
POST /echo 200 2ms
```

Step 3 gives the `Cannot destructure` or an `undefined` body, which proves order matters.

## Exercises

1. Write middleware `countRequests` that counts every request and adds an `x-request-count` response header (`res.set`).
2. Write `requireJson` that returns 415 with a JSON message when a `POST` has no `application/json` content type.
3. Install `cors` and test with a plain HTML page opened from another port that calls `fetch("http://localhost:3000/events")`. Remove `cors` and read the error.

## Quick check

- What must a middleware do to continue the chain? Answer: Call `next()`.
- Where does `express.json()` put the parsed body? Answer: On `req.body`.
- Why does the browser block a call from port 5173 to port 3000? Answer: They are different origins, and the server did not send CORS headers allowing it.

## Recap

- Middleware is `(req, res, next)`. It can change the request, send a response, or call `next()`.
- Order matters: parsers and loggers first, routes next, 404 and errors last.
- `app.use(express.json())` fills `req.body`. Never trust its content.
- Write small middleware for logging, headers, API keys and later login checks.
- Use the `cors` package and name your front end origin.
