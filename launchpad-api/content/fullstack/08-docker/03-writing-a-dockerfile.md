---
title: Writing a Dockerfile
minutes: 40
---
A **Dockerfile** is a text file with instructions that tell Docker how to build an image of your app. In this lesson you will write one for a small Node and Express app, learn every common instruction, understand layers and caching, and build and run your own image.

## The sample app

Create a folder `cafe-api` with three files. First `package.json`:

```json
{
  "name": "cafe-api",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node app.js"
  },
  "dependencies": {
    "express": "^5.0.0"
  }
}
```

Then `app.js`:

```js
import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;

const menu = [
  { id: 1, name: "Buna", price: 25 },
  { id: 2, name: "Shai", price: 15 },
];

app.get("/", (req, res) => res.send("Cafe API"));
app.get("/menu", (req, res) => res.json(menu));

app.listen(PORT, () => console.log(`Listening on port ${PORT}`));
```

Run `npm install` once so that `package-lock.json` is created. Commit that file. It pins exact versions, and Docker will use it.

## Your first Dockerfile

Create a file named exactly `Dockerfile` (capital D, no extension) in the same folder:

```text
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "app.js"]
```

Build it and run it:

```bash
docker build -t cafe-api:1.0 .
docker run -d --name cafe -p 3000:3000 cafe-api:1.0
curl http://localhost:3000/menu
```

```text
[{"id":1,"name":"Buna","price":25},{"id":2,"name":"Shai","price":15}]
```

Now understand each part.

## The instructions

### FROM

`FROM node:22-alpine` chooses the **base image**. Every Dockerfile starts with it. You build on top of an image that already has Node. The `-alpine` variant is small. Other choices are `node:22` (full Debian, large) and `node:22-slim` (smaller Debian).

### WORKDIR

`WORKDIR /app` sets the working folder inside the image. It creates the folder if it does not exist. All later instructions run from there. Use it instead of `RUN cd /app`.

### COPY

`COPY source destination` copies files from your project into the image.

- `COPY package*.json ./` copies `package.json` and `package-lock.json` into `/app/` (the current work directory).
- `COPY . .` copies everything from your project folder into `/app`.

Sources are relative to the **build context**, which is the folder you pass at the end of `docker build`. The final `.` in `docker build -t cafe-api:1.0 .` is this context.

> Note: There is also `ADD`. It can unpack archives and download URLs, which surprises people. Use `COPY` unless you need those extras.

### RUN

`RUN` executes a command **while building** the image and saves the result. Use it to install packages.

- `RUN npm ci --omit=dev` installs exactly what the lock file says and skips dev dependencies. `npm ci` is faster and stricter than `npm install`. It fails if the lock file and `package.json` disagree.
- On Alpine, system packages use `apk`: `RUN apk add --no-cache curl`.

### EXPOSE

`EXPOSE 3000` documents that the app listens on port 3000. It does **not** publish the port. You still need `-p` when you run the container.

### CMD

`CMD ["node", "app.js"]` is the command that runs when a **container starts**. Only the last `CMD` counts.

Use the **exec form**, a JSON array with double quotes. The shell form `CMD node app.js` wraps your program in `/bin/sh`, and then stop signals may not reach Node, so `docker stop` waits 10 seconds before killing it.

### Other instructions you will meet

- `ENV NODE_ENV=production`: set an environment variable that stays in the image.
- `ARG VERSION=1`: a variable that exists only during the build. Pass it with `--build-arg`.
- `USER node`: switch to a non root user (lesson 4).
- `ENTRYPOINT`: a fixed program, with `CMD` giving default arguments. Beginners rarely need it.
- `LABEL`: add metadata such as a maintainer.
- `HEALTHCHECK`: tell Docker how to test the app (lesson 4).

> Tip: Write instructions in capital letters. It is only a habit, but everybody does it, and it makes the file easy to scan.

## Reading the build output

```text
[+] Building 14.2s (10/10) FINISHED
 => [1/5] FROM docker.io/library/node:22-alpine
 => [2/5] WORKDIR /app
 => [3/5] COPY package*.json ./
 => [4/5] RUN npm ci --omit=dev
 => [5/5] COPY . .
 => exporting to image
 => => naming to docker.io/library/cafe-api:1.0
```

Each instruction becomes a step. The last line shows the image name.

## Layers and the build cache

Each instruction creates a **layer**, a saved set of file changes. An image is a stack of layers. Docker caches each layer. On the next build, if an instruction and the files it uses did not change, Docker reuses the cached layer and prints `CACHED`.

The rule: when one layer changes, **all layers after it are rebuilt**.

This is why we copy `package*.json` first, run `npm ci`, and only then copy the source code. Change one line in `app.js` and rebuild:

```text
 => CACHED [2/5] WORKDIR /app
 => CACHED [3/5] COPY package*.json ./
 => CACHED [4/5] RUN npm ci --omit=dev
 => [5/5] COPY . .
```

The slow `npm ci` step is reused. The build takes one or two seconds. Compare with the bad order:

```text
FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm ci --omit=dev
CMD ["node", "app.js"]
```

Here any change to any file invalidates `COPY . .`, so `npm ci` runs again on every build. You waste minutes.

> Tip: Put what changes rarely at the top (base image, dependencies) and what changes often at the bottom (your source code).

Force a build without cache with `docker build --no-cache -t cafe-api:1.0 .`.

## The .dockerignore file

`COPY . .` copies everything in the context. You do not want `node_modules` from your laptop (it may be built for Windows), the `.git` folder, or secret files. Create `.dockerignore` next to the Dockerfile:

```text
node_modules
npm-debug.log
.git
.gitignore
.env
.env.*
Dockerfile
compose.yaml
README.md
```

Each line is a pattern. Files that match are not sent to the build at all. This makes builds faster, images smaller and keeps `.env` out of the image.

> Warning: If you forget to ignore `.env`, `COPY . .` puts your secrets inside the image. Anyone who gets the image can read them.

## Build options and tags

```bash
docker build -t cafe-api:1.0 .
docker build -t cafe-api:latest -t cafe-api:1.0 .
docker build -f Dockerfile.dev -t cafe-api:dev .
docker build --build-arg VERSION=2 -t cafe-api:2 .
```

- `-t name:tag` names the image. Repeat it to add several tags.
- `-f` chooses a Dockerfile with a different name.
- `--build-arg` passes a value for an `ARG`.

See what is inside an image:

```bash
docker history cafe-api:1.0
```

```text
IMAGE          CREATED         CREATED BY                          SIZE
a1b2c3d4e5f6   1 minute ago    CMD ["node" "app.js"]               0B
b2c3d4e5f6a7   1 minute ago    COPY . . # buildkit                 8.2kB
c3d4e5f6a7b8   1 minute ago    RUN npm ci --omit=dev               2.1MB
```

## Overriding settings at run time

The image fixes the defaults, and `docker run` can change them:

```bash
docker run -d -p 4000:4000 -e PORT=4000 --name cafe2 cafe-api:1.0
docker run --rm cafe-api:1.0 node -v
```

```text
v22.11.0
```

The first sets the `PORT` variable so the app listens on 4000, and we publish 4000. The second replaces `CMD` with `node -v`.

## Common mistakes

1. Wrong file name. Error: `failed to read dockerfile: open Dockerfile: no such file or directory`. The file must be called `Dockerfile` or you must use `-f`.
2. Forgetting the final dot. Error: `"docker buildx build" requires exactly 1 argument`. Add the context path `.`.
3. COPY of a missing file. Error: `failed to compute cache key: "/package-lock.json": not found`. Run `npm install` first, or check `.dockerignore`.
4. App listens on `localhost` only. If your code uses `app.listen(PORT, "127.0.0.1")`, the browser gets `curl: (52) Empty reply from server` or a reset. Inside a container the server must listen on all interfaces. Express does this by default when you give no host.
5. Shell form CMD. The container takes 10 seconds to stop. Use the JSON array form.

## Try it

1. Create the three files and the Dockerfile above, plus `.dockerignore`.
2. Build with `docker build -t cafe-api:1.0 .`.
3. Run it on port 3000 and open `/menu`.
4. Change the price of Buna to 30 in `app.js`. Rebuild and look for `CACHED` lines.
5. Remove the old container with `docker rm -f cafe` and run the new image.

You should see the new price and `CACHED` on the dependency steps.

## Exercises

1. Add `ENV NODE_ENV=production` and print `process.env.NODE_ENV` in the root route.
2. Add a `GET /health` route that returns `{"status":"ok"}`, rebuild and test it.
3. Build the bad order Dockerfile as `cafe-api:bad`, change `app.js`, rebuild both and compare the times.

## Quick check

- What is the difference between `RUN` and `CMD`? Answer: `RUN` runs at build time and saves the result in the image. `CMD` runs when a container starts.
- Why copy `package*.json` before the rest of the code? Answer: So the dependency layer stays cached when only source code changes.
- Does `EXPOSE 3000` publish the port? Answer: No, it only documents it. Use `-p` to publish.

## Recap

- A Dockerfile is a list of build steps that starts with `FROM`.
- `WORKDIR`, `COPY` and `RUN` prepare the image. `CMD` starts the app.
- Every instruction is a cached layer, and a change rebuilds all layers after it.
- Copy `package*.json` and install first, then copy the source.
- `.dockerignore` keeps `node_modules`, `.git` and `.env` out of the image.
