---
title: Multi stage builds and safe images
minutes: 35
---
A simple Dockerfile often makes an image that is too big and runs as the all powerful root user. In this lesson you will make images smaller with multi stage builds, run your app as a normal user, and add a health check so Docker knows when your app is really ready.

## Why image size matters

A big image is slow to build, slow to upload, slow to download on a server, and has more software that can contain security holes. Check your sizes:

```bash
docker images
```

```text
REPOSITORY   TAG        IMAGE ID       SIZE
cafe-api     full       1a2b3c4d5e6f   1.12GB
cafe-api     alpine     2b3c4d5e6f7a   188MB
```

The same app can be 1.12 GB with `node:22` and 188 MB with `node:22-alpine`. Three simple ways to shrink an image:

- Use a small base: `-alpine` or `-slim`.
- Install only what you need: `npm ci --omit=dev`.
- Use a multi stage build to leave build tools behind.

## The idea of multi stage builds

Many apps need tools to **build** but not to **run**. A React app needs Node and Vite to build, but the result is just static files. A TypeScript API needs the compiler `tsc`, but at run time only the compiled JavaScript matters.

A **multi stage build** uses several `FROM` lines in one Dockerfile. Each `FROM` starts a new stage. You build in a big first stage, then copy only the result into a clean small last stage. Everything else is thrown away.

### Example: a Vite React app served by nginx

```text
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

Build and run:

```bash
docker build -t cafe-web:1.0 .
docker run -d --name web -p 8080:80 cafe-web:1.0
docker images cafe-web
```

```text
REPOSITORY   TAG   IMAGE ID       SIZE
cafe-web     1.0   3c4d5e6f7a8b   52MB
```

Line by line:

- `FROM node:22-alpine AS build` starts stage one and names it `build`.
- `npm ci` installs all dependencies, including dev tools like Vite. They are needed to build.
- `npm run build` creates the `dist` folder with plain HTML, CSS and JS.
- The second `FROM nginx:1.27-alpine` starts a fresh stage. Node is not in it.
- `COPY --from=build /app/dist /usr/share/nginx/html` takes only the `dist` folder from the first stage and puts it where nginx serves files.

The final image is about 50 MB. The node_modules folder, which could be 300 MB, is not in it.

> Note: Only the last stage becomes the image you run. Earlier stages are cache only.

### Example: a TypeScript API

```text
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
CMD ["node", "dist/index.js"]
```

Three stages. One compiles the TypeScript, one installs only production dependencies, and the last combines the compiled code and the production modules. The TypeScript compiler never reaches the final image.

### Building one stage only

```bash
docker build --target build -t cafe-api:debug .
```

`--target` stops at a named stage. It is handy to debug a build problem.

## Running as a non root user

By default a container process runs as **root** inside the container. If an attacker finds a bug in your app and takes control, root gives them far more power. The safe rule is **least privilege**: run as an ordinary user.

The official Node images already include a user named `node`. Use it:

```text
FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev
COPY --chown=node:node . .
USER node
EXPOSE 3000
CMD ["node", "app.js"]
```

- `COPY --chown=node:node` makes the files belong to the `node` user, so the app can read them.
- `USER node` means every later instruction and the final container run as `node`.

Check it:

```bash
docker run --rm cafe-api:1.0 whoami
```

```text
node
```

For images that have no ready user, create one on Alpine:

```text
RUN addgroup -S app && adduser -S app -G app
USER app
```

> Warning: A non root user cannot listen on ports below 1024. Use 3000 or 8080 inside the container, not 80. The official `nginx` image starts as root. For a non root web server use `nginxinc/nginx-unprivileged`, which listens on 8080.

### Read only and other safety options

You can add more limits when you run a container:

```bash
docker run -d --read-only --memory 256m --cpus 0.5 -p 3000:3000 cafe-api:1.0
```

- `--read-only` makes the container file system read only. Apps that write temp files need `--tmpfs /tmp`.
- `--memory 256m` caps memory. If the app uses more, Docker stops it (out of memory).
- `--cpus 0.5` allows half of one CPU core.

## Health checks

A running container is not always a working app. Node may be stuck or the database connection may be lost while the process is still alive. A **health check** is a small command that Docker runs again and again. If it keeps failing, the container is marked `unhealthy`.

First add a route to the app:

```js
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});
```

Then in the Dockerfile:

```text
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1
```

The options:

- `--interval=30s`: run the check every 30 seconds.
- `--timeout=3s`: the check fails if it takes longer than 3 seconds.
- `--start-period=10s`: failures in the first 10 seconds do not count, while the app boots.
- `--retries=3`: after 3 failures in a row the status becomes `unhealthy`.

The command must exit with 0 when healthy and a non zero number when not. `wget` is included in Alpine images through BusyBox. Slim Debian images lack both `wget` and `curl`. In that case use Node itself:

```text
HEALTHCHECK CMD node -e "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
```

See the result:

```bash
docker ps
```

```text
CONTAINER ID   IMAGE           STATUS                    NAMES
9f8e7d6c5b4a   cafe-api:1.0    Up 1 minute (healthy)     cafe
```

The status moves from `(health: starting)` to `(healthy)`. Read the history with:

```bash
docker inspect -f "{{json .State.Health}}" cafe
```

> Note: Plain Docker only shows the health state. It does not restart an unhealthy container by itself. Compose in lesson 6 uses health to decide start order, and tools like Docker Swarm act on it.

## Other good habits

- Pin versions: `node:22.11-alpine` is more repeatable than `node:22-alpine`, which moves with every patch.
- Combine related `RUN` commands with `&&` to make fewer layers.
- On Alpine use `apk add --no-cache` so the package list is not stored.
- Never copy `.env` or private keys into an image.
- Rebuild often to receive security fixes from the base image.

## Common mistakes

1. Wrong stage name in `COPY --from`. Error: `failed to compute cache key: failed to calculate checksum ... "/app/dist": not found`. Check that the build stage really creates `dist` and that the name after `--from=` matches `AS build`.
2. Permission denied after `USER node`. Error: `EACCES: permission denied, mkdir '/app/node_modules'`. Run `npm ci` before `USER`, or use `COPY --chown`. Do not write files as `node` in folders that belong to root.
3. Non root user on port 80. Error: `Error: listen EACCES: permission denied 0.0.0.0:80`. Use a port above 1024.
4. Health check tool missing. The status stays `unhealthy` and `docker inspect` shows `wget: not found` or `curl: not found`. Install the tool or use the Node form.
5. Health check on the wrong port. The check runs inside the container, so use the container port.

## Try it

1. Take the `cafe-api` from lesson 3. Add `/health` and the non root `USER node` lines.
2. Add the `HEALTHCHECK` line and rebuild.
3. Run it and wait 15 seconds, then run `docker ps`.
4. Run `docker exec cafe whoami`.

You should see `(healthy)` in the status and `node` as the user.

## Exercises

1. Change the health check route so it returns status 500, rebuild and watch the status turn `unhealthy`.
2. Compare the size of `node:22` and `node:22-alpine` as base images for the same app.
3. Create a multi stage Dockerfile for a Vite project with `npm create vite@latest`, then compare the final image size with the build stage size using `--target build`.

## Quick check

- What does `COPY --from=build` do? Answer: It copies files from an earlier build stage into the current stage.
- Why avoid running as root in a container? Answer: If the app is hacked, the attacker has less power.
- What does a health check return when the app is fine? Answer: Exit code 0.

## Recap

- Small images build, ship and start faster and have fewer security risks.
- Multi stage builds compile in one stage and copy only the output into a small final stage.
- Use `USER node` and `COPY --chown` so the app does not run as root.
- Non root users cannot bind ports under 1024.
- `HEALTHCHECK` lets Docker report `healthy` or `unhealthy`.
