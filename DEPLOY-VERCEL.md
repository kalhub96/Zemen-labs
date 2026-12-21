# Deploy: Vercel (web) + Render (API) + Atlas (DB)

## 1 Database
- MongoDB Atlas free M0 cluster
- Database user + Network Access 0.0.0.0/0
- Copy URI: mongodb+srv://USER:PASS@cluster.mongodb.net

## 2 API on Render
- New > Blueprint > pick repo (reads render.yaml)
- Set env: MONGODB_URI, PASSWORD_PEPPER, BOOTSTRAP_TOKEN (openssl rand -base64 48 each), SMTP_URL, MAIL_FROM
- WEB_ORIGIN = your Vercel URL exactly (https://xxx.vercel.app, no slash)
- Note API URL: https://zemen-api.onrender.com
- Free plan sleeps after idle: first request is slow

## 3 Web on Vercel
- Add New Project > repo > Root Directory: launchpad
- Env:
  - NEXT_PUBLIC_API_URL=/api
  - NEXT_PUBLIC_TENANT=smu-cs
  - API_PROXY_URL=https://zemen-api.onrender.com
  - SESSION_COOKIE=__Host-sid
- Deploy, then set WEB_ORIGIN on Render to the final Vercel URL

## 4 Seed once (from your machine)
MONGODB_URI="<atlas uri>" PASSWORD_PEPPER="<same>" BOOTSTRAP_TOKEN="<same>" npm run seed -- smu-cs
(in launchpad-api)

## Check
- https://<vercel>/api/health returns ok
- Sign up, sign in, reload: stays signed in
