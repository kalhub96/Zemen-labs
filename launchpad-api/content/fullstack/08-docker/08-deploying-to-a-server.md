---
title: Deploying to a server
minutes: 45
---
Your app works on your laptop, but nobody else can reach it. To go live you need a computer that is always on and connected to the internet, a domain name, and HTTPS. In this lesson you will rent a small server, log in with SSH, install Docker, point a domain at it, add free HTTPS with Caddy, update the app, make backups and fix common problems.

## The plan

The final picture:

- A **VPS** (virtual private server) that runs Ubuntu and Docker.
- Compose runs `web`, `api`, `db` and `caddy`.
- Caddy is the only service open to the internet. It receives requests on ports 80 and 443, gets a certificate and passes traffic to `web` and `api`.
- A domain such as `cafe.example.com` points to the server.

## Renting a VPS

A VPS is a virtual machine in a data center that you rent by the month. Providers include Hetzner, DigitalOcean, Vultr, Linode and Contabo. Many students find cheaper options or free credit through the GitHub Student Developer Pack. Most providers accept international cards, so check payment options before you choose.

What to choose:

- Operating system: **Ubuntu 24.04 LTS**. LTS means long term support.
- Size: 1 vCPU and 2 GB RAM is comfortable for a small Compose project. 1 GB can work with swap.
- Location: the data center closest to your users. For Ethiopia, Europe is usually nearest.
- Authentication: choose **SSH key** if the provider asks.

After creation you get an **IP address**, for example `203.0.113.10`. We use this example address in the lesson. Use your own.

## SSH keys and the first login

**SSH** (Secure Shell) lets you control a remote computer through your terminal. A key pair has a private key that stays on your laptop and a public key that goes to the server.

Create a key on your laptop (Windows 10 and 11, macOS and Linux all include `ssh`):

```bash
ssh-keygen -t ed25519 -C "my-laptop"
```

```text
Generating public/private ed25519 key pair.
Enter file in which to save the key (/home/you/.ssh/id_ed25519):
Your identification has been saved in /home/you/.ssh/id_ed25519
Your public key has been saved in /home/you/.ssh/id_ed25519.pub
```

Paste the content of `id_ed25519.pub` into the provider's panel when you create the server. Then log in:

```bash
ssh root@203.0.113.10
```

```text
The authenticity of host '203.0.113.10' can't be established.
Are you sure you want to continue connecting (yes/no/[fingerprint])? yes
Welcome to Ubuntu 24.04 LTS
root@cafe-server:~#
```

The question appears only the first time. Answer `yes`.

> Warning: Never share the private key `id_ed25519`. Only the `.pub` file is shareable.

### Basic hardening

Do not work as root every day. Create a user and a simple firewall:

```bash
adduser deploy
usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw enable
```

- `adduser` makes the `deploy` user and asks for a password.
- `rsync` copies your SSH key to the new user.
- `ufw` is Ubuntu's firewall. We allow SSH first, so we do not lock ourselves out, then web traffic.

Open a second terminal and test `ssh deploy@203.0.113.10` before you close the first one.

## Installing Docker on the server

Log in as `deploy` and use the same steps as lesson 1:

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker deploy
exit
```

Log in again so the group applies, then check:

```bash
docker version
docker compose version
```

> Warning: Docker publishes ports by adding its own firewall rules, and these bypass `ufw`. If you write `ports: "5432:5432"` for your database, the whole internet can reach it even if ufw does not allow it. Publish only what must be public. In this lesson only Caddy publishes ports.

## A domain name and DNS

Visitors type names, not IP addresses. **DNS** (Domain Name System) is the phone book that turns `cafe.example.com` into `203.0.113.10`.

1. Buy a domain from a registrar such as Namecheap, Porkbun or Cloudflare. A `.com` is about 10 USD per year. Free subdomain services exist for practice.
2. Open the DNS settings of the domain.
3. Add an **A record**. It maps a name to an IPv4 address.

DNS records you will meet:

- `A`: name to IPv4 address.
- `AAAA`: name to IPv6 address.
- `CNAME`: name to another name.
- `MX`: where email goes.
- `TXT`: free text, used for verification.

Example for the host `cafe`:

```text
Type: A
Name: cafe
Value: 203.0.113.10
TTL: Auto
```

**TTL** (time to live) is how long others may cache the answer. Changes can take from a few minutes to some hours to spread. Check from your laptop:

```bash
dig +short cafe.example.com
```

```text
203.0.113.10
```

`nslookup cafe.example.com` works on Windows. Do not continue until the correct address shows.

## HTTPS with Caddy

**HTTPS** encrypts the traffic between the browser and your server, so passwords cannot be read on the way. A **certificate** proves the server owns the domain. **Let's Encrypt** gives certificates for free. **Caddy** is a web server that asks for and renews them automatically. You do not run any certificate commands.

Create `Caddyfile` in the project folder on the server:

```text
cafe.example.com {
    reverse_proxy /api/* api:3000
    reverse_proxy web:80
}
```

A **reverse proxy** receives requests and forwards them to other services. Here, paths that start with `/api/` go to the API container and everything else goes to the web container. Caddy finds them by their Compose service names.

Now the production `compose.yaml`:

```yaml
services:
  db:
    image: postgres:17
    restart: unless-stopped
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD:?required}
      POSTGRES_DB: cafe
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d cafe"]
      interval: 5s
      retries: 10

  api:
    build: ./api
    restart: unless-stopped
    environment:
      NODE_ENV: production
      DB_HOST: db
      DB_PASSWORD: ${DB_PASSWORD:?required}
    depends_on:
      db:
        condition: service_healthy

  web:
    build: ./web
    restart: unless-stopped

  caddy:
    image: caddy:2
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on:
      - web
      - api

volumes:
  pgdata:
  caddy_data:
  caddy_config:
```

Notice: only `caddy` has `ports`. The `caddy_data` volume stores the certificates, so they survive restarts. If you lose it, Caddy asks for new ones and may hit rate limits.

## Putting the app on the server

Get your code onto the server with Git:

```bash
git clone https://github.com/your-name/cafe.git
cd cafe
nano .env
```

Write `DB_PASSWORD=` with a long random value in `.env`. Create one with `openssl rand -base64 24`. Then start:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f caddy
```

```text
caddy-1  | {"msg":"certificate obtained successfully","identifier":"cafe.example.com"}
```

Open `https://cafe.example.com`. The browser shows a padlock. The first start takes a short time while Caddy gets the certificate. For a private repository use a deploy key or a personal access token.

## Updating the app

When you push new code, update the server:

```bash
cd ~/cafe
git pull
docker compose up -d --build
docker image prune -f
```

Compose recreates only the services whose image changed. Data volumes stay untouched. If an update breaks something, go back with `git checkout <old-commit>` and run `docker compose up -d --build` again.

> Tip: Later you can automate this with GitHub Actions: build images, push to a registry, then run `docker compose pull && docker compose up -d` over SSH.

## Backups

A server can fail or you can delete data by mistake. Make a backup of the database every day and store a copy somewhere else.

```bash
mkdir -p ~/backups
docker compose exec -T db pg_dump -U postgres cafe | gzip > ~/backups/cafe-$(date +%F).sql.gz
```

```text
-rw-rw-r-- 1 deploy deploy 4821 Dec 26 09:00 cafe-2026-12-26.sql.gz
```

`pg_dump` writes the whole database as SQL. `-T` is needed so that `exec` works without a terminal. Restore it with:

```bash
gunzip -c ~/backups/cafe-2026-12-26.sql.gz | docker compose exec -T db psql -U postgres cafe
```

Schedule it with cron. Run `crontab -e` and add:

```text
0 2 * * * cd /home/deploy/cafe && docker compose exec -T db pg_dump -U postgres cafe | gzip > /home/deploy/backups/cafe-$(date +\%F).sql.gz
```

This runs at 02:00 every day. In cron, `%` must be written as `\%`. Copy backups off the server with `scp` or `rsync` to your laptop or a storage service. A backup on the same disk is not enough, and a backup you never tested may not work.

## Troubleshooting checklist

Go from the outside to the inside:

1. **Does the domain point to the server?** `dig +short cafe.example.com` must show your IP.
2. **Can you reach the server?** `ping 203.0.113.10` and `ssh deploy@203.0.113.10`.
3. **Is the firewall open?** `sudo ufw status` must allow 80 and 443. Check the provider's firewall panel too.
4. **Are containers running?** `docker compose ps`. Look for `Exited` or `unhealthy`.
5. **What do the logs say?** `docker compose logs --tail 50 api` and the same for `caddy`.
6. **Do services find each other?** Use service names, never `localhost`.
7. **Are variables set?** `docker compose config`.
8. **Is the disk full?** `df -h`, then `docker system df` and `docker image prune`.
9. **Is memory short?** `free -h`. A killed container shows `Exited (137)`.

## Common mistakes

1. DNS not ready. Caddy logs `challenge failed` or `no valid A records found`. Wait and check with `dig`.
2. Ports 80 or 443 blocked. The certificate request times out. Open them in `ufw` and in the provider panel.
3. 502 Bad Gateway. Caddy cannot reach the service. Check the name and port in the Caddyfile, and that the container is running.
4. Locked out of SSH. You enabled `ufw` before allowing SSH. Use the provider's web console to fix it.
5. Database open to the internet. A `ports` line on `db`. Remove it and recreate the container.
6. Rebuilding on a tiny server runs out of memory. Add swap, or build images on your laptop and push them to a registry.

## Try it

If you do not have a server yet, practice the pieces on your laptop:

1. Create the `Caddyfile` with `localhost` instead of your domain: `localhost { reverse_proxy web:80 }` on separate lines.
2. Run the Compose file and open `https://localhost`. Caddy makes a local certificate, so the browser warns that it is not trusted. This is expected on a laptop.
3. Run the backup command and look at the file with `ls -lh`.

On a real server, replace `localhost` with your domain and expect a normal padlock.

## Exercises

1. Write the commands to create a user, copy an SSH key and enable a firewall on a new server.
2. Restore a backup into a second database named `cafe_test` and check a table with `psql`.
3. Write your own troubleshooting checklist for a `502 Bad Gateway` in five steps.

## Quick check

- Which service should publish ports 80 and 443? Answer: Only the reverse proxy, here Caddy.
- What does an A record do? Answer: It maps a domain name to an IPv4 address.
- Why is a backup on the same server not enough? Answer: If the server or disk fails you lose both the data and the backup.

## Recap

- A VPS with Ubuntu, SSH keys and a firewall is a safe base for your app.
- Install Docker with the official script and run the project with Compose.
- Point a domain to the server with an A record and check with `dig`.
- Caddy gives automatic HTTPS and forwards traffic to your containers by service name.
- Update with `git pull` and `docker compose up -d --build`, and back up the database with `pg_dump`.
