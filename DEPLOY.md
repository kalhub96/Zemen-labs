Deploy Zemen Labs

1. Get a server (Ubuntu, 1 GB RAM or more) and a domain. Point the domain A record at the server IP.
2. Open ports 80 and 443 on the firewall. Install Docker.
3. Copy this folder (with launchpad and launchpad-api inside) to the server.
   Copy .env.prod.example to .env.prod and fill in every value.
   DOMAIN is your domain without https://. Use openssl for the secrets.
4. Start everything:
   docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
   Caddy gets the HTTPS certificate by itself the first time the domain opens.
5. Create the club and its admin (once). Use your own values:
   curl -X POST https://YOUR_DOMAIN/api/tenants -H "content-type: application/json" -H "x-bootstrap-token: YOUR_BOOTSTRAP_TOKEN" -d '{"slug":"smu-cs","name":"SMU CS Club","admin":{"email":"you@example.com","name":"Your Name","password":"ChooseAStrongOne1"}}'
6. Add the starter courses and roadmaps:
   docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm api node dist/seed.js smu-cs
7. Open https://YOUR_DOMAIN and sign in.

Notes
- The session cookie is named __Host-sid in production. It only works over HTTPS on one domain, which this setup gives you.
- Without SMTP_URL, reset and verification links are printed in the API log: docker compose -f docker-compose.prod.yml logs api
- Backup: docker compose -f docker-compose.prod.yml exec mongo mongodump -u USER -p PASSWORD --authenticationDatabase admin --archive > backup.archive
- Update: pull the new code, then run step 4 again.
- Remove BOOTSTRAP_TOKEN from the server after step 5 if you will not create more clubs.
