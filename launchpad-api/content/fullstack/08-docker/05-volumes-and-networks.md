---
title: Volumes and networks
minutes: 35
---
A container forgets everything when you remove it. That is fine for a web server, but a disaster for a database. A container also lives alone in its own network. In this lesson you will keep data with volumes and bind mounts, and you will connect containers so they can talk to each other by name.

## Containers lose their data

Prove it with a small test:

```bash
docker run -d --name demo alpine sleep 3600
docker exec demo sh -c "echo hello > /note.txt"
docker exec demo cat /note.txt
docker rm -f demo
docker run -d --name demo alpine sleep 3600
docker exec demo cat /note.txt
```

```text
hello
cat: can't open '/note.txt': No such file or directory
```

The file lived in the container's writable layer. When the container was removed, the layer was removed too. To keep data you store it **outside** the container. Docker offers two main ways.

## Named volumes

A **volume** is a storage area managed by Docker. It lives on the host, but Docker decides where. It survives when containers are removed.

Create and use one:

```bash
docker volume create cafe-data
docker run -d --name demo -v cafe-data:/data alpine sleep 3600
docker exec demo sh -c "echo hello > /data/note.txt"
docker rm -f demo
docker run --rm -v cafe-data:/data alpine cat /data/note.txt
```

```text
hello
```

The option `-v cafe-data:/data` means: mount the volume `cafe-data` at the folder `/data` inside the container. The second container reads the file the first one wrote.

Volume commands:

```bash
docker volume ls
docker volume inspect cafe-data
docker volume rm cafe-data
docker volume prune
```

```text
DRIVER    VOLUME NAME
local     cafe-data
```

> Warning: `docker volume rm` and `docker volume prune` delete data for good. Docker refuses to remove a volume that a container still uses.

If you use `-v name:/path` and the volume does not exist, Docker creates it. That is the easy way.

### A database that keeps its data

PostgreSQL stores its files in `/var/lib/postgresql/data`. Mount a volume there:

```bash
docker run -d --name cafe-db \
  -e POSTGRES_PASSWORD=secret123 \
  -e POSTGRES_DB=cafe \
  -v cafe-pgdata:/var/lib/postgresql/data \
  postgres:17
```

Create a table, remove the container, start a new one with the same volume and your table is still there:

```bash
docker exec cafe-db psql -U postgres -d cafe -c "CREATE TABLE menu (id serial, name text);"
docker rm -f cafe-db
docker run -d --name cafe-db -e POSTGRES_PASSWORD=secret123 \
  -v cafe-pgdata:/var/lib/postgresql/data postgres:17
docker exec cafe-db psql -U postgres -d cafe -c "\dt"
```

```text
        List of relations
 Schema | Name | Type  |  Owner
--------+------+-------+----------
 public | menu | table | postgres
```

The backslash at the end of a line in bash means the command continues on the next line. On Windows PowerShell use a backtick instead, or write it on one line.

## Bind mounts

A **bind mount** connects a folder from your computer directly into the container. You choose the exact path. It is perfect for development: edit a file on your laptop and the container sees the change at once.

```bash
docker run -d --name site -p 8080:80 \
  -v "$(pwd)/public":/usr/share/nginx/html:ro \
  nginx:1.27-alpine
```

- `$(pwd)/public` is the full path of the `public` folder in your current directory. Docker needs an absolute path for bind mounts. In PowerShell use `${PWD}/public`.
- `:ro` makes it read only inside the container.

Put an `index.html` into `public`, open `http://localhost:8080`, edit the file, refresh the browser and the page changes.

How can Docker tell volumes and bind mounts apart? By the first part. If it starts with `/`, `./` or a drive letter it is a path, so it is a bind mount. If it is a plain name, it is a volume.

The longer `--mount` syntax is clearer and is preferred in scripts:

```bash
docker run --rm --mount type=volume,source=cafe-data,target=/data alpine ls /data
docker run --rm --mount type=bind,source="$(pwd)",target=/work alpine ls /work
```

Which one to use:

- **Volume**: production data, databases, uploads. Docker manages it. Easy to back up and move.
- **Bind mount**: development source code and config files you edit yourself.

> Note: On Windows, bind mounts of folders inside WSL (`\\wsl$\...`) are much faster than folders on `C:`. Keep your projects inside the WSL file system if you use WSL.

## Container networks

Each container has its own network address. Containers on the same Docker **network** can reach each other. On a **user defined bridge network**, Docker also gives them DNS: a container can find another one by its **name**.

Without this feature you would need to find the IP address of the database, and it changes every time.

### Create a network and use it

```bash
docker network create cafe-net
docker run -d --name cafe-db --network cafe-net \
  -e POSTGRES_PASSWORD=secret123 -e POSTGRES_DB=cafe postgres:17
docker run --rm --network cafe-net alpine ping -c 2 cafe-db
```

```text
PING cafe-db (172.18.0.2): 56 data bytes
64 bytes from 172.18.0.2: seq=0 ttl=64 time=0.120 ms
64 bytes from 172.18.0.2: seq=1 ttl=64 time=0.095 ms
```

The Alpine container found `cafe-db` by name. Notice that the database has no `-p` option. Other containers on `cafe-net` can still reach it on port 5432. Only the outside world cannot.

More network commands:

```bash
docker network ls
docker network inspect cafe-net
docker network connect cafe-net some-container
docker network rm cafe-net
```

### Connecting an API to a database

Suppose your Express API uses `pg`, the PostgreSQL client for Node. The connection string uses the **container name** as the host:

```js
import pg from "pg";

const pool = new pg.Pool({
  host: process.env.DB_HOST || "localhost",
  user: "postgres",
  password: process.env.DB_PASSWORD,
  database: "cafe",
  port: 5432,
});
```

Run the API on the same network and pass the host name:

```bash
docker run -d --name cafe-api --network cafe-net \
  -e DB_HOST=cafe-db -e DB_PASSWORD=secret123 \
  -p 3000:3000 cafe-api:1.0
```

Inside the API container, `cafe-db` points to the database container.

> Warning: Inside a container, `localhost` means the container itself, not your computer and not another container. A very common bug is `DB_HOST=localhost` in a container. Use the other container's name.

### Network drivers and the default bridge

- `bridge`: the default driver. Containers on one bridge network talk to each other.
- `host`: the container uses the host network directly. No `-p` needed, but no isolation. It works on Linux only in plain Docker.
- `none`: no network at all.

Containers started without `--network` go on the **default bridge**. On it, name lookup does **not** work. Always create your own network, or use Compose, which does it for you (lesson 6).

### Reaching the host from a container

Sometimes a container must reach a program on your own computer. On Docker Desktop use the name `host.docker.internal`. On Linux add `--add-host=host.docker.internal:host-gateway` to the `docker run` command.

## Ports versus networks

Keep this rule in mind:

- `-p` is for the **outside world** (your browser, your phone) to reach a container.
- A shared network is for **containers** to reach each other.

For safety, publish only the front door, usually the web server or the API. Keep the database private on the network. On a server, a database with `-p 5432:5432` can be found and attacked from the internet.

## Common mistakes

1. Wrong path inside the container. The database starts, but the data is lost after removal. Check the image page on Docker Hub for the right data folder. For PostgreSQL it is `/var/lib/postgresql/data`.
2. Using `localhost` between containers. Error: `Error: connect ECONNREFUSED 127.0.0.1:5432`. Use the container name as host.
3. Name lookup on the default bridge. Error: `ping: bad address 'cafe-db'` or `getaddrinfo ENOTFOUND cafe-db`. Put both containers on the same user defined network.
4. Relative path in a bind mount. Error: `invalid volume specification` or Docker thinks it is a volume name. Use a full path such as `$(pwd)/public`.
5. Changing the database password after the first start. The variable `POSTGRES_PASSWORD` is read only when the data folder is empty. With an old volume the old password stays. Remove the volume (`docker volume rm`) if you may lose the data.

## Try it

1. Create the network `cafe-net` and the volume `cafe-pgdata`.
2. Start PostgreSQL on `cafe-net` with the volume, without publishing a port.
3. Run `docker run --rm --network cafe-net postgres:17 psql -h cafe-db -U postgres -c "SELECT 1"`. Type the password `secret123` when asked, or add `-e PGPASSWORD=secret123`.
4. Remove the database container and start it again with the same volume.

You should see a result table with the value `1`, and your data should survive the restart.

## Exercises

1. Run a bind mounted nginx, edit the `index.html` and confirm the browser shows your change.
2. Make a volume, write a file into it from one Alpine container and read it from another.
3. Start two containers on a user defined network and use `docker exec` and `ping` to reach each by name, then try the same on the default bridge and note the error.

## Quick check

- Which keeps data after `docker rm`, a volume or the container layer? Answer: A volume.
- How does one container find another on a user defined network? Answer: By the container name, through Docker's built in DNS.
- When should you use a bind mount? Answer: In development, to share your source files with the container.

## Recap

- Data inside a container is lost when the container is removed.
- Named volumes keep data and are the right choice for databases.
- Bind mounts share a host folder and suit development.
- Containers on the same user defined network reach each other by name, never by `localhost`.
- Publish ports only for services that the outside world needs.
