---
title: HTTP and your first server
minutes: 35
---
Every web app talks over HTTP. In this lesson you will learn what a request and a response contain, what status codes and headers mean, and build a small JSON server with only the built in `node:http` module. This shows you what Express does for you in the next lesson.

## How HTTP works

**HTTP** (HyperText Transfer Protocol) is the set of rules browsers and servers use to talk. The client sends a **request**. The server sends back one **response**. Then the conversation is over. Each request stands alone.

A request has:

- A **method**: what to do (`GET`, `POST`, ...).
- A **URL path**: what to do it to (`/menu`).
- **Headers**: extra information such as the type of data.
- An optional **body**: data you send, for example a new order.

A response has:

- A **status code**: a number that tells how it went.
- **Headers**.
- A **body**: the data, such as HTML or JSON.

Here is a raw request and response, as text:

```text
GET /menu HTTP/1.1
Host: localhost:3000
Accept: application/json
```

```text
HTTP/1.1 200 OK
Content-Type: application/json

[{"name":"coffee","price":40}]
```

### The parts of a URL

```text
http://localhost:3000/menu/2?sort=price&limit=5
```

- `http`: the protocol.
- `localhost`: the host. `localhost` means your own computer.
- `3000`: the **port**, a numbered door on the computer. One program listens on one port.
- `/menu/2`: the path.
- `?sort=price&limit=5`: the **query string**, extra named values.

### Methods

- `GET`: read data. Never changes anything.
- `POST`: create something new.
- `PUT`: replace something.
- `PATCH`: change part of something.
- `DELETE`: remove something.

### Status codes

Status codes are grouped by their first digit.

- `200 OK`: it worked.
- `201 Created`: something new was made.
- `204 No Content`: it worked and there is nothing to send back.
- `301` and `302`: go to another URL (redirect).
- `400 Bad Request`: the client sent something wrong.
- `401 Unauthorized`: you are not logged in.
- `403 Forbidden`: you are logged in but not allowed.
- `404 Not Found`: no such thing.
- `500 Internal Server Error`: the server has a bug.

> Tip: 2xx means success, 4xx means the client made a mistake, 5xx means the server made a mistake.

## Your first server

```js
import http from "node:http";

const server = http.createServer((req, res) => {
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/plain");
  res.end("Hello from Node");
});

server.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
```

Run it:

```bash
node --watch server.js
```

```text
Server running on http://localhost:3000
```

Open `http://localhost:3000` in your browser and you see `Hello from Node`.

How it works:

- `http.createServer(handler)` makes a server. The handler runs once for every request.
- `req` is the request. `res` is the response you build.
- `res.end(text)` sends the body and finishes the response. If you never call `end`, the browser waits forever.
- `server.listen(port, callback)` starts listening. The callback runs when it is ready.

### What is in the request

```js
import http from "node:http";

const server = http.createServer((req, res) => {
  console.log(req.method, req.url);
  console.log(req.headers["user-agent"]);
  res.end("ok");
});

server.listen(3000);
```

Visit `http://localhost:3000/menu?sort=price` and the terminal shows:

```text
GET /menu?sort=price
Mozilla/5.0 (X11; Linux x86_64) ...
```

Your browser also asks for `/favicon.ico`, so you may see a second line. That is normal.

- `req.method`: the method as an upper case string.
- `req.url`: path plus query string.
- `req.headers`: an object. Header names are in lower case.

## Routing by hand

**Routing** means choosing what to do based on the method and path.

```js
import http from "node:http";

const menu = [
  { id: 1, name: "Coffee", price: 40 },
  { id: 2, name: "Tea", price: 25 },
];

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/menu") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(menu));
    return;
  }

  res.statusCode = 404;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(3000);
```

Test it with curl, a command line tool for HTTP:

```bash
curl -i http://localhost:3000/menu
```

```text
HTTP/1.1 200 OK
Content-Type: application/json
Date: Fri, 25 Dec 2026 09:00:00 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Content-Length: 70

[{"id":1,"name":"Coffee","price":40},{"id":2,"name":"Tea","price":25}]
```

`-i` shows the response headers. Now a path that does not exist:

```bash
curl -i http://localhost:3000/orders
```

```text
HTTP/1.1 404 Not Found
Content-Type: application/json
...

{"error":"Not found"}
```

`new URL(req.url, base)` splits the URL for you. `url.pathname` is `/menu` and `url.searchParams.get("sort")` reads query values.

### A small helper

Repeating three lines for every response is boring. Write a helper:

```js
function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}
```

Now `sendJson(res, 200, menu)` does it all. Express gives you `res.json()` which is the same idea.

## Reading a request body

When a client sends data with `POST`, the body arrives in pieces called chunks. Request objects are async iterable, so you can read them with `for await`.

```js
async function readJson(req) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
  }
  return JSON.parse(text);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/menu") {
    try {
      const item = await readJson(req);
      item.id = menu.length + 1;
      menu.push(item);
      sendJson(res, 201, item);
    } catch {
      sendJson(res, 400, { error: "Body must be valid JSON" });
    }
    return;
  }
  sendJson(res, 404, { error: "Not found" });
});
```

Send data with curl:

```bash
curl -i -X POST http://localhost:3000/menu \
  -H "Content-Type: application/json" \
  -d '{"name":"Cake","price":60}'
```

```text
HTTP/1.1 201 Created
Content-Type: application/json
...

{"name":"Cake","price":60,"id":3}
```

- `-X POST` sets the method.
- `-H` adds a header. `Content-Type: application/json` tells the server the body is JSON.
- `-d` is the body.

Send broken JSON like `-d '{name'` and you get `400` with our message, because `JSON.parse` threw and `catch` ran.

> Note: This is already a lot of work for one route. Express will do routing, JSON bodies and errors in a few lines.

## Headers

Headers are `name: value` pairs. Common ones:

- `Content-Type`: the format of the body. `application/json`, `text/html`, `text/plain`.
- `Content-Length`: body size in bytes. Node adds it for you.
- `Accept`: what the client wants back.
- `Authorization`: login proof, used in lesson 9.
- `Location`: where a redirect goes.
- `Set-Cookie`: stores a cookie in the browser.

Set a header with `res.setHeader(name, value)`. Read one from `req.headers`, in lower case.

## Stopping and port errors

Press `Ctrl+C` to stop. If you start a second copy while the first still runs:

```text
Error: listen EADDRINUSE: address already in use :::3000
```

Stop the other copy, or use another port.

## Common mistakes

1. Forgetting `res.end()`. The browser spins and never shows anything. Always end the response.
2. Sending twice: `Error [ERR_HTTP_HEADERS_SENT]: Cannot set headers after they are sent to the client`. This happens when two code paths both respond. Add `return` after each `end`.
3. Sending an object: `TypeError [ERR_INVALID_ARG_TYPE]: The "chunk" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received an instance of Object`. Use `JSON.stringify` first.
4. Port in use: `Error: listen EADDRINUSE: address already in use :::3000`. Stop the old process.
5. Setting the wrong `Content-Type`. The browser then shows JSON as plain text or fails to parse it.

## Try it

Build `server.js` with these routes and test each with curl.

1. `GET /` returns the text `Cafe API`.
2. `GET /menu` returns the menu as JSON with status 200.
3. `GET /menu/health` is not defined, so it returns 404 JSON.

Expected for the first one:

```bash
curl http://localhost:3000/
```

```text
Cafe API
```

## Exercises

1. Add `GET /time` that returns `{"time": "..."}` with the current ISO time.
2. Read the query string on `/menu`. Return only items whose price is at most `?max=30`.
3. Add `DELETE /menu` that returns status 405 (Method Not Allowed) with a JSON message.

## Quick check

- What does a status code starting with 4 mean? Answer: The client made a mistake, such as a wrong URL or bad data.
- Which call finishes a response? Answer: `res.end()`.
- What does `Content-Type: application/json` tell the receiver? Answer: That the body is JSON text.

## Recap

- HTTP is request and response. Requests have a method, path, headers and maybe a body. Responses have a status, headers and a body.
- `http.createServer` runs your handler for every request, and `listen` picks the port.
- Status codes: 2xx success, 4xx client error, 5xx server error.
- Routing by hand means checking `req.method` and the path, and it gets long fast.
- Use curl with `-i`, `-X`, `-H` and `-d` to test.
