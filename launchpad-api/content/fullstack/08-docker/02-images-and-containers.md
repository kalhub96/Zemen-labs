---
title: Images and containers
minutes: 35
---
Now that Docker works, you will learn the daily commands: download images, start containers, open ports, read logs, run commands inside a container, stop and remove things. These commands are the base of everything else in this course.

## Pulling images and tags

An image name has up to three parts: `registry/user/name:tag`. For official images the user part is omitted, so `node:22` means the official Node image, tag `22`.

A **tag** is a label for a version. Examples:

- `node:22` is the latest Node 22.x release.
- `node:22-alpine` is Node 22 on the small Alpine Linux base.
- `node:22.11.0` is one exact version.
- `node:latest` or just `node` means the tag `latest`. It changes over time, so avoid it for real projects.

Download one without running it:

```bash
docker pull nginx:1.27-alpine
```

```text
1.27-alpine: Pulling from library/nginx
Digest: sha256:...
Status: Downloaded newer image for nginx:1.27-alpine
docker.io/library/nginx:1.27-alpine
```

List your local images:

```bash
docker images
```

```text
REPOSITORY   TAG           IMAGE ID       CREATED        SIZE
nginx        1.27-alpine   a1b2c3d4e5f6   3 weeks ago    48MB
alpine       latest        9876543210ab   2 months ago   8.3MB
hello-world  latest        d2c94e258dcb   1 year ago     13.3kB
```

`docker image ls` does the same thing. Delete an image with `docker rmi nginx:1.27-alpine` (or `docker image rm`).

### Docker Hub

**Docker Hub** at hub.docker.com is the public registry. You can search it in the browser. Look for the **Docker Official Image** label and a high download count. Official images for `node`, `nginx`, `postgres`, `redis` and `mysql` are trustworthy. The page of each image lists its tags and shows the right settings.

> Warning: Anyone can upload to Docker Hub. An unknown image can hold malware. Prefer official images and verified publishers.

## Running a container

The main command is `docker run IMAGE`. Try a web server:

```bash
docker run nginx:1.27-alpine
```

```text
/docker-entrypoint.sh: Configuration complete; ready for start up
```

The terminal is now stuck, because nginx runs in the foreground and prints its logs. Press `Ctrl+C` to stop it. Usually you want it in the background.

### Detached mode, names and ports

```bash
docker run -d --name web -p 8080:80 nginx:1.27-alpine
```

```text
3f2a9c1b7d4e8a65c0b1f2e3d4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3
```

The long text is the container ID. The options:

- `-d` (detached) runs it in the background.
- `--name web` gives it a name. Without it Docker invents a funny name like `quirky_turing`.
- `-p 8080:80` publishes a port: `HOST_PORT:CONTAINER_PORT`. Traffic to port 8080 of your computer goes to port 80 inside the container.

Open `http://localhost:8080` in your browser. You see the nginx welcome page.

Why do we need `-p`? A container has its own network. Nothing from outside can reach it until you publish a port. Inside, nginx listens on 80. On your computer you choose any free port, here 8080.

### Other useful run options

- `--rm`: remove the container when it stops.
- `-e NAME=value`: set an environment variable inside the container.
- `-it`: interactive terminal, so you can type into the container.
- `-p 127.0.0.1:8080:80`: publish only to your own computer, not to the network.

> Tip: Two containers cannot use the same host port. If 8080 is taken, choose 8081.

## Looking at containers

```bash
docker ps
```

```text
CONTAINER ID   IMAGE               COMMAND                  STATUS         PORTS                  NAMES
3f2a9c1b7d4e   nginx:1.27-alpine   "/docker-entrypoint...."  Up 2 minutes   0.0.0.0:8080->80/tcp   web
```

`docker ps` shows only running containers. Add `-a` to show stopped ones too.

```bash
docker ps -a
```

```text
CONTAINER ID   IMAGE         COMMAND    STATUS                     NAMES
a1b2c3d4e5f6   hello-world   "/hello"   Exited (0) 10 minutes ago  eager_hopper
3f2a9c1b7d4e   nginx...      ...        Up 2 minutes               web
```

`Exited (0)` means the program ended normally. A number other than 0 means an error.

### Logs

Everything the program prints goes to the container logs.

```bash
docker logs web
docker logs -f web
docker logs --tail 20 web
```

```text
172.17.0.1 - - [26/Dec/2026:09:10:11 +0000] "GET / HTTP/1.1" 200 615 "-" "Mozilla/5.0"
```

- `-f` follows the log live, like `tail -f`. Stop with `Ctrl+C`. The container keeps running.
- `--tail 20` shows only the last 20 lines.
- `-t` adds timestamps.

### Inspect

```bash
docker inspect web
```

This prints a large JSON document: IP address, mounts, environment variables, restart policy and more. You can filter with a format string:

```bash
docker inspect -f "{{.State.Status}}" web
```

```text
running
```

## Running commands inside a container

`docker exec` runs a command inside a container that is already running.

```bash
docker exec web ls /usr/share/nginx/html
```

```text
50x.html
index.html
```

For a shell inside, use `-it`:

```bash
docker exec -it web sh
```

```text
/ # whoami
root
/ # exit
```

- `-i` keeps input open and `-t` gives a terminal. Use both together.
- Alpine images have `sh` but often not `bash`. Debian based images have `bash`.
- Changes you make inside by hand are lost when the container is removed. Never treat a container as a place to keep work.

> Note: `docker run` creates a new container from an image. `docker exec` talks to a container that already exists. Beginners mix these up.

## Stopping, starting and removing

```bash
docker stop web
docker start web
docker restart web
docker rm web
```

```text
web
web
web
web
```

- `docker stop` sends a polite stop signal (SIGTERM). After 10 seconds it forces the stop (SIGKILL).
- `docker start` starts a stopped container again with the same settings.
- `docker rm` deletes a stopped container. For a running one use `docker rm -f web`.
- A stopped container still exists and uses a little disk. Clean up often.

Handy cleanup commands:

```bash
docker container prune
docker image prune
docker system prune
```

`container prune` removes all stopped containers. `image prune` removes unused untagged images. `system prune` does both and more. Docker asks `Are you sure you want to continue? [y/N]` first.

### Restart policies

If the server reboots or the program crashes, you want the container to come back. Use `--restart`:

```bash
docker run -d --name web --restart unless-stopped -p 8080:80 nginx:1.27-alpine
```

- `no`: never restart. This is the default.
- `on-failure`: restart only if the exit code is not 0.
- `always`: always restart, even after you stop it when the engine restarts.
- `unless-stopped`: always restart, except if you stopped it yourself. Best for servers.

## A real example: a database in one command

Without Docker you would install PostgreSQL by hand. With Docker:

```bash
docker run -d --name cafe-db -e POSTGRES_PASSWORD=secret123 -p 5432:5432 postgres:17
docker logs cafe-db
```

```text
PostgreSQL init process complete; ready for start up.
database system is ready to accept connections
```

Connect with `psql` from inside the container:

```bash
docker exec -it cafe-db psql -U postgres
```

```text
psql (17.2)
Type "help" for help.

postgres=#
```

Remove it when you finish: `docker rm -f cafe-db`. Be careful: the data inside is deleted with the container. Lesson 5 shows how to keep data.

## Common mistakes

1. Port already used. Error: `Bind for 0.0.0.0:8080 failed: port is already allocated`. Choose another host port or stop the other container.
2. Name already used. Error: `Conflict. The container name "/web" is already in use`. Remove the old one with `docker rm web` or pick a new name.
3. Forgetting `-p`. The container runs but the browser shows `This site can't be reached`. Publish the port.
4. Swapping the port numbers. In `-p 80:8080` the first is the host side. Read it as host first, container second.
5. A container exits at once. Check `docker logs NAME`. A database image that needs a password and does not get one prints an error and stops: `Database is uninitialized and superuser password is not specified`.

## Try it

1. Start nginx: `docker run -d --name site -p 8081:80 nginx:1.27-alpine`.
2. Open `http://localhost:8081`.
3. Run `docker logs site` and find your browser request.
4. Run `docker exec site cat /etc/nginx/nginx.conf` and read the file.
5. Stop and remove it: `docker rm -f site`.

You should see the welcome page and a log line with `GET / HTTP/1.1" 200`.

## Exercises

1. Run two nginx containers at the same time on ports 8082 and 8083, then list them with `docker ps`.
2. Start a container with `-it` from `alpine`, create a file inside with `touch a.txt`, exit, and start the same container again. Is the file still there? Then try with a new `docker run`.
3. Run `redis:7-alpine` detached, then use `docker exec -it NAME redis-cli` and run `ping`. What does it answer?

## Quick check

- What does `-p 3000:80` mean? Answer: Host port 3000 forwards to container port 80.
- Which command shows stopped containers too? Answer: `docker ps -a`.
- Which restart policy suits a server best? Answer: `unless-stopped`.

## Recap

- `docker pull` downloads images and tags select versions. Avoid `latest` for real work.
- `docker run -d --name NAME -p HOST:CONTAINER IMAGE` starts a background container with a published port.
- `docker ps`, `docker logs` and `docker exec` let you look inside.
- `docker stop` and `docker rm` end a container. Data inside is lost on removal.
- Restart policies bring containers back after a crash or reboot.
