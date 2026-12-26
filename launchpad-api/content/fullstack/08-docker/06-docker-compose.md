---
title: Docker Compose
minutes: 40
---
Real apps have several parts: a web front end, an API and a database. Starting each with a long `docker run` command is slow and easy to get wrong. **Docker Compose** lets you describe all parts in one file and start them with one command. In this lesson you will write a `compose.yaml` for a web, an API and a database.

## The project layout

We will run the cafe system. Your folder looks like this:

```text
cafe/
  compose.yaml
  api/
    Dockerfile
    package.json
    app.js
  web/
    Dockerfile
    (a Vite React project)
```

The API Dockerfile is the one from lessons 3 and 4. The web Dockerfile is the multi stage nginx one from lesson 4. Compose will build and run them together.

## YAML in two minutes

Compose files use **YAML**. The rules are simple:

- Indentation with spaces shows structure. Use two spaces. Never use tabs.
- `key: value` is a pair.
- A list item starts with `- `.
- Text after `#` is a comment.
- Strings with a colon, such as port mappings, are safest in quotes.

```yaml
name: Buna
tags:
  - hot
  - drink
price: 25
```

An indentation mistake changes the meaning or breaks the file, so go slowly.

## Your first compose.yaml

Name the file `compose.yaml`. The older name `docker-compose.yml` still works. Do not write a `version:` line. Compose v2 ignores it and prints a warning.

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: secret123
      POSTGRES_DB: cafe
    volumes:
      - pgdata:/var/lib/postgresql/data

  api:
    build: ./api
    ports:
      - "3000:3000"
    environment:
      DB_HOST: db
      DB_PASSWORD: secret123
    depends_on:
      - db

  web:
    build: ./web
    ports:
      - "8080:80"
    depends_on:
      - api

volumes:
  pgdata:
```

The file has two top level keys: `services` and `volumes`. Meaning of each part:

- **services**: each name (`db`, `api`, `web`) is one container definition.
- `image`: use a ready image from a registry.
- `build`: build an image from the Dockerfile in that folder.
- `ports`: the same as `-p`. Write it as a quoted string `"HOST:CONTAINER"`.
- `environment`: the same as `-e`.
- `volumes` under a service: mounts, like `-v`. The top level `volumes` section declares the named volume.
- `depends_on`: start order.

Compose creates a network for the project automatically. Every service joins it, and each service name is a host name. That is why the API uses `DB_HOST: db`.

## Starting and stopping

Run these in the folder that holds `compose.yaml`:

```bash
docker compose up -d --build
```

```text
[+] Running 5/5
 ✔ Network cafe_default    Created
 ✔ Volume "cafe_pgdata"    Created
 ✔ Container cafe-db-1     Started
 ✔ Container cafe-api-1    Started
 ✔ Container cafe-web-1    Started
```

- `up` creates and starts everything.
- `-d` runs in the background.
- `--build` rebuilds images first. Without it Compose reuses old images.

The names start with the folder name (`cafe`) as the **project name**. Open `http://localhost:8080` for the web and `http://localhost:3000/menu` for the API.

Daily commands:

```bash
docker compose ps
docker compose logs
docker compose logs -f api
docker compose exec db psql -U postgres -d cafe
docker compose restart api
docker compose stop
docker compose start
docker compose down
docker compose down -v
```

```text
NAME         IMAGE       COMMAND                  SERVICE   STATUS         PORTS
cafe-api-1   cafe-api    "docker-entrypoint.s…"   api       Up 2 minutes   0.0.0.0:3000->3000/tcp
cafe-db-1    postgres:17 "docker-entrypoint.s…"   db        Up 2 minutes   5432/tcp
cafe-web-1   cafe-web    "/docker-entrypoint.…"   web       Up 2 minutes   0.0.0.0:8080->80/tcp
```

- `ps` lists the containers of this project.
- `logs` shows logs of all services. Add a service name to see one. `-f` follows.
- `exec` runs a command in a running service. You use the service name, not the container name.
- `stop` and `start` pause and resume. `restart` restarts.
- `down` stops and **removes** containers and the network. Named volumes stay, so your data is safe.
- `down -v` also removes the volumes. This deletes your database data.

> Warning: `docker compose down -v` is destructive. Use it only when you want a clean start.

Other helpful commands: `docker compose build` builds without starting, `docker compose pull` downloads newer images, `docker compose config` prints the final merged file and finds errors, and `docker compose up api` starts only `api` and the services it needs.

## Start order: depends_on and health checks

With plain `depends_on`, Compose only starts the database **container** first. It does not wait until PostgreSQL accepts connections, and that takes a few seconds. The API may start too early and crash with `ECONNREFUSED`.

Fix it with a health check on the database and a condition on the dependency:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: secret123
      POSTGRES_DB: cafe
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d cafe"]
      interval: 5s
      timeout: 3s
      retries: 10
      start_period: 10s

  api:
    build: ./api
    depends_on:
      db:
        condition: service_healthy
```

`pg_isready` is a tool inside the PostgreSQL image. It exits with 0 when the server is ready. The `api` service now waits until `db` is **healthy**.

The conditions you can use:

- `service_started`: the container has started. This is the default.
- `service_healthy`: the health check passes.
- `service_completed_successfully`: the service ran and exited with 0. Useful for one time jobs such as migrations.

> Tip: Even with this, write your API so it retries the database connection. Databases can restart later too.

## Useful service options

```yaml
  api:
    build:
      context: ./api
      dockerfile: Dockerfile
    image: cafe-api:1.0
    container_name: cafe-api
    restart: unless-stopped
    ports:
      - "3000:3000"
    command: ["node", "app.js"]
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3000/health"]
      interval: 30s
```

- `build` as a map sets `context` and `dockerfile` and more.
- `image` next to `build` gives the built image a name.
- `container_name` fixes the name. Skip it in most cases, because it stops you from scaling and can clash.
- `restart` is the restart policy from lesson 2.
- `command` overrides the `CMD` of the image.
- `healthcheck` here overrides the `HEALTHCHECK` of the Dockerfile.

### Development with a bind mount

For development, mount your source code and use `node --watch` so the API reloads on every save:

```yaml
  api:
    build: ./api
    command: ["node", "--watch", "app.js"]
    volumes:
      - ./api:/app
      - /app/node_modules
```

The first line shares your folder. The second line, an anonymous volume, keeps the `node_modules` folder from the image so your host folder does not hide it.

### Only publish what you need

In the examples the `db` service has no `ports`. The API reaches it over the project network. Your tools can still use it with `docker compose exec`. If you really need to open it from your laptop, use `"127.0.0.1:5432:5432"` so only your own machine can connect.

## Common mistakes

1. Tabs in the YAML. Error: `yaml: line 4: found character that cannot start any token`. Use spaces only.
2. Wrong indentation. Errors look like `services.api additional properties 'bild' not allowed` for a typo, or `yaml: mapping values are not allowed in this context` for a bad indent. Run `docker compose config` to see where it breaks.
3. API crashes at start with `ECONNREFUSED`. The database was not ready. Add the health check and `condition: service_healthy`.
4. Changes to code have no effect. The old image is reused. Run `docker compose up -d --build`.
5. Port clash. Error: `Bind for 0.0.0.0:3000 failed: port is already allocated`. Stop the other program or change the left side of the port mapping.
6. Using the old command `docker-compose`. Use `docker compose`.

## Try it

1. Create the folder structure with your cafe API and a simple web page.
2. Write the compose file with `db`, `api` and `web`, using the health check version for `db`.
3. Run `docker compose up -d --build` and then `docker compose ps`.
4. Open `/menu`. Run `docker compose logs api`.
5. Run `docker compose down`, then `up -d` again. Your database tables should still exist.

You should see all three services `Up` and `db` marked `(healthy)`.

## Exercises

1. Add `restart: unless-stopped` to all services and test with `docker kill` on one container.
2. Add a `redis` service and connect to it from the API by the host name `redis`.
3. Write down which options you would change for development and which for production. We use this idea in the next lesson.

## Quick check

- How does the `api` service reach the `db` service? Answer: By the host name `db`, the service name, on the project network.
- What is the difference between `down` and `down -v`? Answer: `down` keeps named volumes. `down -v` deletes them too.
- Why use `condition: service_healthy`? Answer: To start the API only after the database accepts connections.

## Recap

- Compose describes many containers in one `compose.yaml` file.
- `docker compose up -d --build` starts everything, and `docker compose down` removes it.
- Each service name is a host name on the automatic project network.
- Health checks with `service_healthy` solve start order problems.
- Use `logs`, `ps` and `exec` with service names to look inside.
