# Deploy Zemen Labs

Pick one setup. All of them need a domain with HTTPS because the session cookie is __Host-sid.

## A VPS with Docker (everything in containers)

1 Server: Ubuntu, 1 GB RAM or more. Point the domain A record at its IP. Open ports 80 and 443.
2 Install Docker with Compose 2.20 or newer.
3 Copy the repo to the server (git clone).
4 Configure:
```
cp .env.prod.example .env.prod
nano .env.prod
```
Fill DOMAIN, MONGO_PASSWORD, PASSWORD_PEPPER, BOOTSTRAP_TOKEN. Make secrets with openssl rand -base64 48.
5 Start:
```
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```
Caddy gets the HTTPS certificate by itself on first visit.
6 Create the club and admin (once):
```
curl -X POST https://YOUR_DOMAIN/api/tenants -H "content-type: application/json" \
  -H "x-bootstrap-token: YOUR_BOOTSTRAP_TOKEN" \
  -d '{"slug":"smu-cs","name":"SMU CS Club","admin":{"email":"you@example.com","name":"Your Name","password":"ChooseAStrongOne1"}}'
```
7 Seed content:
```
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm api node dist/seed.js smu-cs
```
8 Open https://YOUR_DOMAIN.

What runs: caddy (HTTPS and routing) then web (3000) and api (4000) then mongo (no published port, data in the mongo-data volume).

## B VPS with Docker plus Atlas

Same as A with two edits in .env.prod:
- delete the COMPOSE_PROFILES line so the mongo container does not start
- set MONGODB_URI to the Atlas string

In Atlas allow the server IP under Network Access.

## C Vercel plus Render plus Atlas

1 Atlas: free M0 cluster, a database user (letters and digits only), allow 0.0.0.0/0, copy the URI.
2 Render: New then Blueprint, branch with render.yaml. Set MONGODB_URI, PASSWORD_PEPPER, BOOTSTRAP_TOKEN, WEB_ORIGIN, MAIL_FROM and one email key (Render free blocks SMTP so use BREVO_API_KEY or MAILJET keys).
3 Vercel: import the repo, Root Directory launchpad. Set NEXT_PUBLIC_API_URL=/api, NEXT_PUBLIC_TENANT=smu-cs, API_PROXY_URL=https://YOUR_API.onrender.com, SESSION_COOKIE=__Host-sid. Redeploy after any change.
4 Create the club (POST to the Render URL /tenants as in A step 6), then from your machine in launchpad-api run the seed with MONGODB_URI, PASSWORD_PEPPER and BOOTSTRAP_TOKEN exported:
```
npm run seed -- smu-cs
```
5 WEB_ORIGIN on Render must equal the Vercel address exactly.
Free Render sleeps when idle so the first request is slow.

## D VPS without Docker

1 Install Node 22, MongoDB 8 (or use Atlas), Caddy or nginx.
2 API:
```
cd launchpad-api
npm ci
npm run build
NODE_ENV=production PORT=4000 MONGODB_URI=... PASSWORD_PEPPER=... BOOTSTRAP_TOKEN=... WEB_ORIGIN=https://YOUR_DOMAIN TRUST_PROXY=1 node dist/server.js
```
3 Web:
```
cd launchpad
npm ci
NEXT_PUBLIC_API_URL=/api NEXT_PUBLIC_TENANT=smu-cs npm run build
SESSION_COOKIE=__Host-sid npx next start -p 3000
```
4 Keep both alive with systemd or pm2.
5 Proxy: use the Caddyfile in this repo. Change api:4000 to 127.0.0.1:4000 and web:3000 to 127.0.0.1:3000.
6 Create the club and seed as in A.

## Operations

| Task | Command (setup A) |
|---|---|
| Logs | docker compose -f docker-compose.prod.yml logs -f api |
| Update | git pull then run the start command again |
| Backup | docker compose -f docker-compose.prod.yml exec mongo mongodump -u USER -p PASSWORD --authenticationDatabase admin --archive > backup.archive |
| Restore | docker compose -f docker-compose.prod.yml exec -T mongo mongorestore -u USER -p PASSWORD --authenticationDatabase admin --archive < backup.archive |
| Email test | npm run mail:test -- you@example.com (in launchpad-api with the same env) |

## Troubleshooting

| Message | Cause |
|---|---|
| Bad origin | WEB_ORIGIN differs from the address in the browser |
| Sign up is closed for this club | Club not created or not seeded |
| Cannot reach the server | /api not forwarded. Check API_PROXY_URL or Caddy |
| bad auth: authentication failed | Wrong Mongo user or password in the URI |
| Cannot sign in after moving servers | PASSWORD_PEPPER changed |
| Emails missing | Check API log for Mailjet or Brevo or SMTP error |

Remove BOOTSTRAP_TOKEN from the server once all clubs exist.
