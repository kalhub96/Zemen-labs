# Zemen Labs

Multi tenant learning platform for a university CS club. Students follow roadmaps and courses, finish lessons, submit projects and earn certificates. Mentors manage content and review work.

## Parts

| Part | Folder | Tech | Port |
|---|---|---|---|
| Web | launchpad | Next.js 16, React 19, Tailwind 4 | 3000 |
| API | launchpad-api | Express 5, TypeScript, Node 22 | 4000 |
| Database | none | MongoDB 8 | 27017 |

The web app calls the API at /api on its own domain. The browser never talks to MongoDB. Only the API does.

## Run locally

```
# 1 database
cd launchpad-api
docker compose up -d mongo

# 2 api
cp .env.example .env     # set PASSWORD_PEPPER and BOOTSTRAP_TOKEN
npm install
npm run dev

# 3 first club and admin (once)
curl -X POST http://localhost:4000/tenants -H "content-type: application/json" \
  -H "x-bootstrap-token: YOUR_BOOTSTRAP_TOKEN" \
  -d '{"slug":"smu-cs","name":"SMU CS Club","admin":{"email":"you@example.com","name":"Your Name","password":"ChooseAStrongOne1"}}'
npm run seed -- smu-cs

# 4 web (new terminal)
cd launchpad
npm install
npm run dev
```

Open http://localhost:3000.

## Environment

API (launchpad-api/.env)

| Name | Meaning |
|---|---|
| MONGODB_URI | Mongo connection string |
| MONGODB_DB | Database name, default zemen |
| PASSWORD_PEPPER | 32+ random chars. Never change after users exist |
| BOOTSTRAP_TOKEN | 24+ random chars. Needed to create a club |
| WEB_ORIGIN | Exact browser address, e.g. https://zemen.example.com |
| TRUST_PROXY | Proxy hops in front of the API. Caddy 1. Vercel plus Render 2 |
| SMTP_URL | smtps://user:pass@host:465 |
| BREVO_API_KEY | Email over HTTPS. Use when SMTP ports are blocked |
| MAILJET_API_KEY and MAILJET_SECRET_KEY | Same idea as Brevo |
| MAIL_FROM | Zemen Labs <address@domain> |

With no email setting, reset and verify links print in the API log.

Web (build time)

| Name | Meaning |
|---|---|
| NEXT_PUBLIC_API_URL | /api (same origin) |
| NEXT_PUBLIC_TENANT | Club slug, e.g. smu-cs |
| SESSION_COOKIE | sid in dev. __Host-sid in production |
| API_PROXY_URL | Optional. Forwards /api to another host (Vercel) |

NEXT_PUBLIC values are baked in at build. Rebuild after changing them.

## Deploy

Pick a setup in DEPLOY.md.

| Setup | Web | API | Database |
|---|---|---|---|
| A VPS with Docker | container | container | container |
| B VPS with Docker plus Atlas | container | container | Atlas |
| C Vercel plus Render plus Atlas | Vercel | Render | Atlas |
| D VPS without Docker | Node process | Node process | local Mongo |

## Tests and checks

```
cd launchpad-api && TEST_MONGODB_URI=mongodb://localhost:27017 npm test
cd launchpad && npm run lint && npx tsc --noEmit && npm run build
```

## Security notes

- Passwords: PBKDF2 SHA256 with salt and pepper
- Sessions: server side, httpOnly cookie, CSRF check on Origin
- Lockout: 5 failed sign ins lock the account 15 minutes
- Never commit .env or .env.prod
