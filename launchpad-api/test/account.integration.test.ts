import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, type Database } from "../src/db.js";
import type { Mail } from "../src/lib/mailer.js";

const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const BOOT = "b".repeat(30);

describe.skipIf(!uri)("Password reset, email verification, search and notifications", () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;
  const outbox: Mail[] = [];
  const run = Date.now().toString(36);
  const T = `ac-${run}`;
  const post = (url: string, body?: object) => request(app).post(url).set("Origin", origin).send(body);
  const tokenFrom = (m: Mail) => new URL(m.text.match(/https?:\/\/\S+/)![0]).searchParams.get("token")!;
  const last = (to: string) => [...outbox].reverse().find((m) => m.to === to)!;

  beforeAll(async () => {
    const cfg = loadConfig({ NODE_ENV: "test", MONGODB_URI: uri!, MONGODB_DB: `zemen_acct_${run}`, PASSWORD_PEPPER: "p".repeat(40), BOOTSTRAP_TOKEN: BOOT, WEB_ORIGIN: origin } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    app = createApp(db, cfg, { send: async (m) => void outbox.push(m) });
    const res = await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug: T, name: T, admin: { email: `admin@${T}.test`, name: "Admin User", password: "Passw0rdOne" } });
    expect(res.status).toBe(201);
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  it("signup sends a verification link and verifying marks the account", async () => {
    const a = request.agent(app);
    const res = await a.post("/auth/register").set("Origin", origin).send({ tenant: T, name: "Mimi Kid", email: "mimi@x.test", password: "Passw0rdOne" });
    expect(res.status).toBe(201);
    expect(res.body.user.emailVerified).toBe(false);
    await new Promise((r) => setTimeout(r, 100));
    const mail = last("mimi@x.test");
    expect(mail.subject).toMatch(/Verify/);
    const token = tokenFrom(mail);
    expect((await post("/auth/verify", { token })).status).toBe(204);
    expect((await post("/auth/verify", { token })).status).toBe(400);
    expect((await a.get("/auth/me")).body.user.emailVerified).toBe(true);
  });

  it("resend works for unverified members and a new link replaces the old one", async () => {
    const a = request.agent(app);
    await a.post("/auth/register").set("Origin", origin).send({ tenant: T, name: "Resend Kid", email: "resend@x.test", password: "Passw0rdOne" });
    await new Promise((r) => setTimeout(r, 100));
    const first = tokenFrom(last("resend@x.test"));
    expect((await a.post("/auth/verify/resend").set("Origin", origin).send()).status).toBe(204);
    const second = tokenFrom(last("resend@x.test"));
    expect(second).not.toBe(first);
    expect((await post("/auth/verify", { token: first })).status).toBe(400);
    expect((await post("/auth/verify", { token: second })).status).toBe(204);
  });

  it("forgot never reveals whether the email exists", async () => {
    const before = outbox.length;
    expect((await post("/auth/forgot", { tenant: T, email: "ghost@x.test" })).status).toBe(204);
    expect((await post("/auth/forgot", { tenant: "no-such-club", email: "ghost@x.test" })).status).toBe(204);
    expect(outbox.length).toBe(before);
  });

  it("reset changes the password once, signs out other sessions and clears a lockout", async () => {
    const old = request.agent(app);
    await old.post("/auth/register").set("Origin", origin).send({ tenant: T, name: "Reset Kid", email: "reset@x.test", password: "Passw0rdOne" });
    for (let i = 0; i < 5; i++) await post("/auth/login", { tenant: T, email: "reset@x.test", password: "WrongPass123" });
    expect((await post("/auth/login", { tenant: T, email: "reset@x.test", password: "Passw0rdOne" })).status).toBe(401);

    expect((await post("/auth/forgot", { tenant: T, email: "reset@x.test" })).status).toBe(204);
    const token = tokenFrom(last("reset@x.test"));
    expect((await post("/auth/reset", { token, next: "weak" })).status).toBe(400);
    expect((await post("/auth/reset", { token, next: "BrandNew12345" })).status).toBe(204);
    expect((await post("/auth/reset", { token, next: "Another12345" })).status).toBe(400);

    expect((await old.get("/auth/me")).status).toBe(401);
    expect((await post("/auth/login", { tenant: T, email: "reset@x.test", password: "Passw0rdOne" })).status).toBe(401);
    expect((await post("/auth/login", { tenant: T, email: "reset@x.test", password: "BrandNew12345" })).status).toBe(200);
  });

  it("an expired token is refused", async () => {
    await post("/auth/register", { tenant: T, name: "Late Kid", email: "late@x.test", password: "Passw0rdOne" });
    await post("/auth/forgot", { tenant: T, email: "late@x.test" });
    const token = tokenFrom(last("late@x.test"));
    await db.authTokens.updateMany({ kind: "reset" }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await post("/auth/reset", { token, next: "BrandNew12345" })).status).toBe(400);
  });

  it("search finds published courses only and stays inside the club", async () => {
    const admin = request.agent(app);
    await admin.post("/auth/login").set("Origin", origin).send({ tenant: T, email: `admin@${T}.test`, password: "Passw0rdOne" });
    const c = await admin.post("/courses").set("Origin", origin).send({ title: "Searchable Rust", summary: "Learn Rust from scratch today.", track: "Full Stack", difficulty: "Beginner", format: "Text" });
    await admin.post(`/courses/${c.body.id}/lessons`).set("Origin", origin).send({ title: "First" });
    await admin.post("/courses").set("Origin", origin).send({ title: "Searchable Hidden Draft", summary: "Not published yet at all.", track: "Full Stack", difficulty: "Beginner", format: "Text" });
    const kid = request.agent(app);
    await kid.post("/auth/login").set("Origin", origin).send({ tenant: T, email: "mimi@x.test", password: "Passw0rdOne" });
    expect((await kid.get("/search?q=searchable")).body.courses).toHaveLength(0);
    await admin.patch(`/courses/${c.body.id}`).set("Origin", origin).send({ status: "published" });
    const found = (await kid.get("/search?q=searchable")).body;
    expect(found.courses.map((x: { title: string }) => x.title)).toEqual(["Searchable Rust"]);
    expect((await kid.get("/search?q=task")).body.projects).toHaveLength(1);
    expect((await kid.get("/search?q=a")).status).toBe(400);
    expect((await kid.get("/search?q=.*")).body.courses).toHaveLength(0);
  });

  it("notifications show announcements and clear after reading", async () => {
    const admin = request.agent(app);
    await admin.post("/auth/login").set("Origin", origin).send({ tenant: T, email: `admin@${T}.test`, password: "Passw0rdOne" });
    const kid = request.agent(app);
    await kid.post("/auth/login").set("Origin", origin).send({ tenant: T, email: "mimi@x.test", password: "Passw0rdOne" });
    expect((await kid.get("/notifications")).body.unread).toBe(0);
    await admin.post("/announcements").set("Origin", origin).send({ title: "Hack night", body: "Friday at 6" });
    const res = await kid.get("/notifications");
    expect(res.body.unread).toBe(1);
    expect(res.body.items[0].title).toBe("Hack night");
    expect((await kid.post("/notifications/read").set("Origin", origin).send()).status).toBe(204);
    const after = await kid.get("/notifications");
    expect(after.body.unread).toBe(0);
    expect(after.body.items).toHaveLength(1);
  });
});
