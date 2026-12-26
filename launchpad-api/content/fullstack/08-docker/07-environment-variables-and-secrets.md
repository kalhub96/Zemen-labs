---
title: Environment variables and secrets
minutes: 35
---
Your app needs settings that change between your laptop and the server: database host, port, passwords, API keys. Hard coding them in the code or the image is a serious mistake. In this lesson you will pass settings in safely with environment variables and env files, keep secrets out of images and Git, and set up different configurations for development and production.

## What are environment variables

An **environment variable** is a named value that the operating system gives to a program when it starts. In Node you read them with `process.env`.

```js
const port = process.env.PORT || 3000;
const dbHost = process.env.DB_HOST || "localhost";
console.log(port, dbHost);
```

Run it with different values:

```bash
node app.js
PORT=4000 DB_HOST=db node app.js
```

```text
3000 localhost
4000 db
```

The code stays the same, only the environment changes. This idea is the third rule of the "twelve factor app" method: keep configuration in the environment, not in the code. The same image can then run in development, testing and production.

> Note: Every value in `process.env` is a string. `process.env.PORT` is `"4000"`, not the number 4000. Convert with `Number(...)` when needed.

## Passing variables to a container

### One by one with -e

```bash
docker run --rm -e GREETING=Selam alpine sh -c 'echo $GREETING'
```

```text
Selam
```

If you give only the name, `-e GREETING`, Docker copies the value from your current shell.

### From a file with --env-file

Create a file named `.env.docker`:

```text
PORT=3000
DB_HOST=cafe-db
DB_USER=postgres
DB_PASSWORD=secret123
```

```bash
docker run --rm --env-file .env.docker alpine env
```

The rules for env files:

- One `KEY=value` per line.
- Lines starting with `#` are comments.
- Do not put spaces around `=`.
- In `docker run --env-file`, quotes are **not** removed. `NAME="Buna"` gives the value `"Buna"` with the quotes. Write `NAME=Buna`.

### Inside the Dockerfile with ENV

```text
ENV NODE_ENV=production
ENV PORT=3000
```

`ENV` sets a **default** that is part of the image. Use it for harmless settings like `NODE_ENV`. A value passed with `-e` at run time overrides it.

## Never put secrets in an image

A **secret** is a value that must stay private: passwords, API keys, tokens, private keys. Look at this bad Dockerfile:

```text
FROM node:22-alpine
WORKDIR /app
COPY . .
ENV DB_PASSWORD=secret123
RUN npm ci
CMD ["node", "app.js"]
```

Two leaks. `ENV DB_PASSWORD` is saved in the image. And `COPY . .` may copy a `.env` file into it. Anyone who gets the image can read both:

```bash
docker history --no-trunc cafe-api:bad
docker run --rm cafe-api:bad env
docker run --rm cafe-api:bad cat /app/.env
```

```text
ENV DB_PASSWORD=secret123
DB_PASSWORD=secret123
DB_PASSWORD=secret123
```

Deleting the file in a later layer does not help. Earlier layers still contain it. `ARG` values are also visible in `docker history`.

The rules:

1. Never write secrets in the Dockerfile with `ENV` or `ARG`.
2. Never `COPY` a `.env` file into an image. List it in `.dockerignore`.
3. Pass secrets when the container **starts**, from outside the image.
4. Never push secrets to Git or Docker Hub.

> Warning: If a secret was ever pushed to GitHub or inside a public image, assume it is stolen. Change it (rotate it) at once. Deleting the commit is not enough, because bots copy new commits within minutes.

## The .env file with Compose

Compose reads a file named `.env` in the project folder automatically. It uses it to fill `${VARIABLE}` placeholders inside `compose.yaml`.

`.env`:

```text
DB_PASSWORD=secret123
DB_NAME=cafe
API_PORT=3000
```

`compose.yaml`:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}

  api:
    build: ./api
    ports:
      - "${API_PORT:-3000}:3000"
    environment:
      DB_HOST: db
      DB_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
      DB_NAME: ${DB_NAME}
```

Placeholder forms:

- `${VAR}`: the value, or empty if missing.
- `${VAR:-default}`: use `default` when `VAR` is unset or empty.
- `${VAR:?message}`: stop with `message` as an error when it is missing. Great for required secrets.

If you forget the variable:

```text
error while interpolating services.api.environment.DB_PASSWORD: required variable DB_PASSWORD is missing a value: DB_PASSWORD is required
```

Check what Compose will really use with `docker compose config`. It prints the file with all values filled in. Careful, it shows secrets on screen.

### env_file in a service

To pass a whole file into the container, use `env_file`:

```yaml
  api:
    build: ./api
    env_file:
      - ./api/.env.api
```

Every line of that file becomes a variable inside the `api` container. The difference to remember:

- The project `.env` fills placeholders in `compose.yaml`.
- `env_file` puts variables inside the container.

## Keeping .env out of Git

Add these lines to `.gitignore`:

```text
.env
.env.*
!.env.example
```

Then commit a template named `.env.example` with fake values:

```text
DB_PASSWORD=change-me
DB_NAME=cafe
API_PORT=3000
```

A new teammate copies it and fills real values:

```bash
cp .env.example .env
```

Check that Git ignores the real file:

```bash
git status
git check-ignore -v .env
```

```text
.gitignore:1:.env	.env
```

If `.env` is already tracked, ignoring is not enough. Run `git rm --cached .env`, commit, and rotate the passwords.

## Secrets as files

Environment variables can leak in logs, crash reports and `docker inspect`. A safer pattern passes a secret as a **file**. Compose supports this with the `secrets` key:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password

secrets:
  db_password:
    file: ./secrets/db_password.txt
```

Compose mounts the file at `/run/secrets/db_password` inside the container. Official images like `postgres` and `mysql` understand variables ending in `_FILE`. In your own Node app read the file:

```js
import { readFileSync } from "node:fs";

const password = process.env.DB_PASSWORD_FILE
  ? readFileSync(process.env.DB_PASSWORD_FILE, "utf8").trim()
  : process.env.DB_PASSWORD;
```

Add `secrets/` to `.gitignore`. For secrets needed only while building, such as a private npm token, use BuildKit build secrets (`RUN --mount=type=secret,id=npm_token ...`), which never reach the image layers.

## Development versus production

The two settings are never the same. Development wants live reload, debug logs and an open database port. Production wants small images, restart policies and a closed database.

Compose merges files. By default it reads `compose.yaml` and, if present, `compose.override.yaml`. Put the shared part in `compose.yaml` and development extras in the override:

```yaml
services:
  api:
    command: ["node", "--watch", "app.js"]
    volumes:
      - ./api:/app
      - /app/node_modules
    environment:
      NODE_ENV: development
  db:
    ports:
      - "127.0.0.1:5432:5432"
```

For production use an explicit file and skip the override:

```yaml
services:
  api:
    restart: unless-stopped
    environment:
      NODE_ENV: production
  db:
    restart: unless-stopped
```

```bash
docker compose -f compose.yaml -f compose.prod.yaml up -d --build
```

Later files win. Options with single values are replaced, and lists such as `ports` are added together.

> Tip: Use a different `.env` on the server with strong, unique passwords. A password that worked in development must never be used in production.

### Frontend variables are public

A React app built by Vite reads variables that start with `VITE_`. They are put into the JavaScript **at build time**, and every visitor can read them in the browser. Never put a secret in a `VITE_` variable. Secrets belong to the API only.

## Common mistakes

1. Quotes inside an env file passed to `docker run`. The value includes the quote characters. Remove them.
2. Placeholders stay empty. Warning: `The "DB_PASSWORD" variable is not set. Defaulting to a blank string.` The `.env` file is in the wrong folder or has the wrong name. It must sit next to `compose.yaml`.
3. Changing `.env` but nothing changes. Variables are read when containers are created. Run `docker compose up -d` again so containers are recreated.
4. `.env` committed to Git. Remove it with `git rm --cached .env` and rotate every secret in it.
5. Password changed for PostgreSQL but the old one still works. The password is stored in the volume at first start (lesson 5).

## Try it

1. Create `.env` with `DB_PASSWORD` and `DB_NAME`, and a `.env.example` with fake values.
2. Use the placeholders in your `compose.yaml` from lesson 6.
3. Add `.env` to `.gitignore` and `.dockerignore`.
4. Run `docker compose config` and find your values. Then remove `.env` and run it again to see the error.

You should see the `required variable ... is missing` message after you remove the file.

## Exercises

1. Add `NODE_ENV` to your API and return it from `GET /info`. Run with development and production values.
2. Create `compose.override.yaml` that opens the database on `127.0.0.1:5432` and confirm `docker compose ps` shows it.
3. Move the database password to a Compose secret file and make the API read it from `DB_PASSWORD_FILE`.

## Quick check

- Why is `ENV DB_PASSWORD=...` in a Dockerfile bad? Answer: The secret is stored in the image and anyone with the image can read it.
- What does `${PORT:-3000}` mean in Compose? Answer: Use `PORT`, or 3000 if it is unset or empty.
- Which file should be committed, `.env` or `.env.example`? Answer: `.env.example`, with fake values.

## Recap

- Configuration belongs in environment variables, not in code or images.
- Pass values with `-e`, `--env-file`, `environment` or `env_file`.
- Never bake secrets into an image, and never commit `.env` to Git.
- Use `${VAR:?message}` for required values and commit `.env.example` as a template.
- Use `compose.override.yaml` and a production file to separate development from production.
