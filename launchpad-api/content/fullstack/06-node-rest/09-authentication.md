---
title: Authentication and passwords
minutes: 45
---
Authentication means proving who you are, usually with an email and a password. Most real APIs need it and it is easy to get wrong. In this lesson you will store passwords safely, build register and login routes, keep users logged in with a cookie session, compare it with JWT, protect routes and slow down password guessing.

## Never store passwords as text

If your database leaks, every password in it leaks too. People reuse passwords, so one leak can open their email and bank accounts. The rule is: **never store the password. Store a hash.**

A **hash** is a one way scramble. The same input gives the same output, but you cannot reverse it.

Two bad ideas:

- Plain text: anyone who reads the database sees all passwords.
- A bare fast hash like SHA256: attackers keep lists of common passwords with their SHA256 values, and a graphics card tries billions of guesses per second.

You need a hash that is slow on purpose and unique per user. That uses two ideas:

- A **salt**: random bytes made for each user and mixed into the hash. Two users with the same password get different hashes, and ready made lists do not work. The salt is not secret. It is stored beside the hash.
- A **slow hash function**, built for passwords: `scrypt`, `bcrypt` or `argon2`. They use time and memory on purpose, so each guess is costly.

## Hash with scrypt

Node has `scrypt` built in, in `node:crypto`. No install is needed. We wrap it in `auth/password.js`:

```js
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  const [saltHex, keyHex] = stored.split(":");
  const key = await scryptAsync(password, Buffer.from(saltHex, "hex"), KEY_LENGTH);
  return timingSafeEqual(key, Buffer.from(keyHex, "hex"));
}
```

- `promisify(scrypt)` makes the callback function work with `await`.
- `randomBytes(16)` makes a fresh salt for each password.
- `scryptAsync(password, salt, 64)` returns a 64 byte key.
- We save `salt:key` as one hex text.
- `verifyPassword` reads the salt back, hashes the attempt and compares.
- `timingSafeEqual` compares in constant time, so timing leaks nothing.

Test it: `verifyPassword("coffee-2026", stored)` gives `true` for the same password, and `false` for `"coffee-2027"`.

### bcrypt and argon2

Many teams use a package. After `npm install bcrypt`, `await bcrypt.hash("coffee-2026", 12)` makes a hash with the salt inside, and `await bcrypt.compare(password, hash)` checks it. The `12` is the cost: each extra number doubles the work. `argon2` is the newest design. Any of the three is fine. Never use `sha256`, `md5` or plain text.

### The pepper idea

A **pepper** is a secret value kept in the server settings, not in the database. You mix it into every password before hashing. If an attacker steals only the database, they also lack the pepper.

In code: `createHmac("sha256", process.env.PEPPER).update(password).digest("hex")` gives the value to pass to `scryptAsync` in place of the raw password.

A pepper adds a layer. It does not replace salt and a slow hash.

## Register and login routes

Users live in a `users` collection with a unique index on `email`. Never return the hash.

```js
import { Router } from "express";
import { z } from "zod";

export const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(50),
  email: z.email().toLowerCase(),
  password: z.string().min(8).max(128),
});

router.post("/register", validateBody(registerSchema), async (req, res) => {
  const { name, email, password } = req.body;
  const user = { name, email, passwordHash: await hashPassword(password) };

  try {
    const { insertedId } = await getDb().collection("users").insertOne(user);
    res.status(201).json({ id: insertedId, name, email });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, "Email already used");
    throw err;
  }
});
```

- `.toLowerCase()` makes `Ruth@x.com` and `ruth@x.com` the same user.
- `max(128)` stops huge passwords.
- The response never has `passwordHash`.

Login gives the same answer for a wrong email and a wrong password:

```js
const loginSchema = z.object({ email: z.email().toLowerCase(), password: z.string().min(1) });

router.post("/login", validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const user = await getDb().collection("users").findOne({ email });
  const ok = user && (await verifyPassword(password, user.passwordHash));
  if (!ok) throw new HttpError(401, "Wrong email or password");

  const token = await createSession(user._id);
  res.cookie("sid", token, cookieOptions).json({ id: user._id, name: user.name });
});
```

> Warning: Answer a wrong email and a wrong password the same way. Otherwise attackers learn which emails have accounts.

## Sessions and cookies

HTTP forgets everything between requests, so after login the browser must send proof each time. There are two common ways.

### Cookie session

A **session** is a record on the server. The server makes a long random token, saves it with the user id, and sends it in a **cookie**: a small value the browser stores and sends back with every request.

Install `cookie-parser` (`npm install cookie-parser`) to read cookies:

```js
import { randomBytes, createHash } from "node:crypto";

const sha = (text) => createHash("sha256").update(text).digest("hex");
const DAY = 86400000;

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * DAY,
};

export async function createSession(userId) {
  const token = randomBytes(32).toString("hex");
  await getDb().collection("sessions").insertOne({
    tokenHash: sha(token),
    userId,
    expiresAt: new Date(Date.now() + 7 * DAY),
  });
  return token;
}
```

The cookie options matter:

- `httpOnly: true`: page JavaScript cannot read the cookie, so an injected script (XSS) cannot steal it.
- `secure: true`: sent only over HTTPS. On in production.
- `sameSite: "lax"`: not sent on most requests started by other sites. This helps against CSRF, where another site tricks the browser into calling your API.
- `maxAge`: how long the browser keeps it.

We store only a SHA256 of the token. A fast hash is fine here because 32 random bytes cannot be guessed. If the collection leaks, the real tokens stay safe.

> Tip: A TTL index deletes old sessions: `createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })`.

### JWT instead

A **JWT** (JSON Web Token) is signed text that holds data such as the user id. The server keeps nothing and checks the signature on each request. The `jsonwebtoken` package offers `jwt.sign({ sub: id }, secret, { expiresIn: "15m" })` and `jwt.verify(token, secret)`.

Compare:

- Cookie session: end it any time by deleting the record. One lookup per request.
- JWT: no lookup. You cannot cancel one early, so keep it short.

For a first project, use cookie sessions. Do not keep a JWT in `localStorage`, because any injected script can read it.

## Protect routes with middleware

Write a middleware that finds the user. If there is none, it answers 401.

```js
import cookieParser from "cookie-parser";

app.use(cookieParser());

export async function requireAuth(req, res, next) {
  const token = req.cookies.sid;
  if (!token) throw new HttpError(401, "Please log in");

  const session = await getDb().collection("sessions").findOne({
    tokenHash: sha(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) throw new HttpError(401, "Please log in");

  req.user = await getDb().collection("users")
    .findOne({ _id: session.userId }, { projection: { passwordHash: 0 } });
  next();
}
```

Use it on any route:

```js
router.post("/", requireAuth, validateBody(eventSchema), async (req, res) => {
  const event = { ...req.body, ownerId: req.user._id, createdAt: new Date() };
  // insert as before
});

router.get("/me", requireAuth, (req, res) => res.json(req.user));
```

For ownership, filter updates by `{ _id, ownerId: req.user._id }`. 401 means not logged in, 403 means logged in but not allowed.

### Logout

Logout deletes the session and the cookie:

```js
router.post("/logout", requireAuth, async (req, res) => {
  await getDb().collection("sessions").deleteOne({ tokenHash: sha(req.cookies.sid) });
  res.clearCookie("sid").status(204).end();
});
```

The record is gone, so a copied cookie is useless.

## Rate limiting and lockout

Attackers try thousands of passwords. Two defences:

- **Rate limiting**: allow only a few requests per time window from one address (`npm install express-rate-limit`).
- **Lockout**: stop logins to one account for a while after too many failures.

```js
import { rateLimit } from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: "Too many attempts, try again later" },
});

router.post("/login", loginLimiter, validateBody(loginSchema), loginHandler);
```

The eleventh try in 15 minutes gets status `429 Too Many Requests` and that message.

For lockout, keep `failedLogins` and `lockUntil` on the user. Add 1 on each wrong password. At 5, set `lockUntil` 15 minutes ahead and reset the count. While `lockUntil` is in the future, answer 429. Reset the count after a good login.

> Note: Lockout can be abused against others, so keep it short.

## Common mistakes

1. Storing `password` as received. Always store `passwordHash` and never log or return it.
2. Hashing passwords with `sha256`. It is too fast. Use scrypt, bcrypt or argon2.
3. Reading `req.cookies.sid` without `cookieParser()`: `TypeError: Cannot read properties of undefined (reading 'sid')`. Add `app.use(cookieParser())` before the routes.
4. Cookie not sent from a front end on another origin. Use `fetch(url, { credentials: "include" })` and CORS with `credentials: true`.


## Try it

1. Add `auth/password.js` and test it.
2. Add `/api/auth/register`, `/login`, `/logout` and `/me`.
3. With curl, save the cookie with `-c jar.txt` at login, then call `/api/auth/me` with `-b jar.txt`. Without the cookie you should get `{"error":"Please log in"}`.

## Exercises

1. Make `hashPassword` add the pepper from `process.env.PEPPER`.
2. Add `ownerId` to events. Only the owner may `PATCH` or `DELETE`. Return 403 for others.
3. Add a `role` field and a `requireRole("admin")` middleware.

## Quick check

- Why add a salt? Answer: So equal passwords give different hashes and prepared lists of hashes do not work.
- What does `httpOnly` do on a cookie? Answer: It stops page JavaScript from reading the cookie, which protects it from XSS theft.
- What is the difference between 401 and 403? Answer: 401 means not logged in. 403 means logged in but not allowed.

## Recap

- Store a salted hash made with scrypt, bcrypt or argon2. Never plain text or bare SHA256. A pepper is an extra secret in the environment.
- Register validates, hashes and handles duplicate emails. Login gives one error for any failure.
- A cookie session stores a random token on the server. Use httpOnly, secure and sameSite cookies. Logout deletes the session.
- JWT is stateless and short lived. It cannot be cancelled early.
- `requireAuth` middleware protects routes. Rate limiting and lockout slow down password guessing.
