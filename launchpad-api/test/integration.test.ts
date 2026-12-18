import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, type Database } from "../src/db.js";

// Runs only when a real MongoDB is available (docker compose or CI).
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const BOOT = "b".repeat(30);

describe.skipIf(!uri)("API with MongoDB", () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;
  const run = Date.now().toString(36);
  const A = `alpha-${run}`;
  const B = `beta-${run}`;

  const agent = () => request.agent(app);
  const post = (a: ReturnType<typeof agent>, url: string, body: object) => a.post(url).set("Origin", origin).send(body);

  async function tenant(slug: string, adminEmail: string) {
    const res = await request(app)
      .post("/tenants")
      .set("x-bootstrap-token", BOOT)
      .send({ slug, name: slug, admin: { email: adminEmail, name: "Admin User", password: "Passw0rdOne" } });
    expect(res.status).toBe(201);
  }
  async function login(slug: string, email: string, password = "Passw0rdOne") {
    const a = agent();
    const res = await post(a, "/auth/login", { tenant: slug, email, password });
    return { a, res };
  }

  beforeAll(async () => {
    const cfg = loadConfig({
      NODE_ENV: "test",
      MONGODB_URI: uri!,
      MONGODB_DB: `zemen_test_${run}`,
      PASSWORD_PEPPER: "p".repeat(40),
      BOOTSTRAP_TOKEN: BOOT,
      WEB_ORIGIN: origin,
    } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    app = createApp(db, cfg);
    await tenant(A, "admin@a.test");
    await tenant(B, "admin@b.test");
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  it("rejects a duplicate tenant slug", async () => {
    const res = await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug: A, name: "Duplicate Co", admin: { email: "z@z.test", name: "Zed Zed", password: "Passw0rdOne" } });
    expect(res.status).toBe(409);
  });

  it("lets someone sign up as a student and signs them in", async () => {
    const a = agent();
    const res = await post(a, "/auth/register", { tenant: A, name: "New Student", email: "New@A.test", password: "Passw0rdOne" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("student");
    expect(res.body.user.email).toBe("new@a.test");
    expect((await a.get("/auth/me")).body.user.name).toBe("New Student");
    expect((await post(agent(), "/auth/register", { tenant: A, name: "Again", email: "new@a.test", password: "Passw0rdOne" })).status).toBe(409);
    expect((await a.get("/users")).status).toBe(403);
  });

  it("blocks signup when a tenant closes it or does not exist", async () => {
    await db.tenants.updateOne({ slug: B }, { $set: { allowSignup: false } });
    expect((await post(agent(), "/auth/register", { tenant: B, name: "Late Comer", email: "late@b.test", password: "Passw0rdOne" })).status).toBe(403);
    expect((await post(agent(), "/auth/register", { tenant: "no-such-club", name: "Late Comer", email: "late@b.test", password: "Passw0rdOne" })).status).toBe(403);
    await db.tenants.updateOne({ slug: B }, { $set: { allowSignup: true } });
  });

  it("logs in, sets an httpOnly cookie and returns me", async () => {
    const { a, res } = await login(A, "admin@a.test");
    expect(res.status).toBe(200);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(String(res.headers["set-cookie"])).toMatch(/HttpOnly/i);
    expect((await a.get("/auth/me")).body.user.email).toBe("admin@a.test");
  });

  it("gives the same error for a wrong password, unknown email and unknown tenant", async () => {
    const bodies = await Promise.all([
      login(A, "admin@a.test", "WrongPass1"),
      login(A, "ghost@a.test"),
      login("nosuch-tenant", "admin@a.test"),
    ]);
    for (const { res } of bodies) {
      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Wrong email or password");
    }
  });

  it("does not let a tenant B user sign in to tenant A", async () => {
    expect((await login(A, "admin@b.test")).res.status).toBe(401);
  });

  it("locks the account after 5 wrong passwords", async () => {
    const { a: admin } = await login(A, "admin@a.test");
    await post(admin, "/users", { email: "lock@a.test", name: "Lock Me", role: "student", password: "Passw0rdOne" });
    for (let i = 0; i < 5; i++) await login(A, "lock@a.test", "WrongPass1");
    expect((await login(A, "lock@a.test")).res.status).toBe(401); // right password, still locked
  });

  describe("users CRUD", () => {
    it("creates, reads, lists, updates and deletes inside the tenant", async () => {
      const { a } = await login(A, "admin@a.test");
      const created = await post(a, "/users", { email: "Student1@A.test", name: "Student One", role: "student", password: "Passw0rdOne" });
      expect(created.status).toBe(201);
      expect(created.body.email).toBe("student1@a.test");
      const id = created.body.id;

      expect((await post(a, "/users", { email: "student1@a.test", name: "Dup", role: "student", password: "Passw0rdOne" })).status).toBe(409);
      expect((await a.get(`/users/${id}`)).body.name).toBe("Student One");
      const list = await a.get("/users?role=student&q=student%20one");
      expect(list.body.total).toBe(1);

      const upd = await a.patch(`/users/${id}`).set("Origin", origin).send({ role: "mentor" });
      expect(upd.body.role).toBe("mentor");
      expect((await a.patch(`/users/${id}`).set("Origin", origin).send({})).status).toBe(400);

      expect((await a.delete(`/users/${id}`).set("Origin", origin)).status).toBe(204);
      expect((await a.get(`/users/${id}`)).status).toBe(404);
    });

    it("never shows or touches another tenant's users", async () => {
      const { a: adminA } = await login(A, "admin@a.test");
      const { a: adminB } = await login(B, "admin@b.test");
      const bUser = await post(adminB, "/users", { email: "secret@b.test", name: "Beta Person", role: "student", password: "Passw0rdOne" });
      const id = bUser.body.id;
      expect((await adminA.get(`/users/${id}`)).status).toBe(404);
      expect((await adminA.patch(`/users/${id}`).set("Origin", origin).send({ name: "Hacked" })).status).toBe(404);
      expect((await adminA.delete(`/users/${id}`).set("Origin", origin)).status).toBe(404);
      expect((await adminA.get("/users?q=secret")).body.total).toBe(0);
      expect((await adminB.get(`/users/${id}`)).body.name).toBe("Beta Person");
    });

    it("blocks non admins and self harm", async () => {
      const { a: admin } = await login(A, "admin@a.test");
      await post(admin, "/users", { email: "plain@a.test", name: "Plain User", role: "student", password: "Passw0rdOne" });
      const { a: student } = await login(A, "plain@a.test");
      expect((await student.get("/users")).status).toBe(403);
      const me = (await admin.get("/auth/me")).body.user.id;
      expect((await admin.delete(`/users/${me}`).set("Origin", origin)).status).toBe(400);
      expect((await admin.patch(`/users/${me}`).set("Origin", origin).send({ role: "student" })).status).toBe(400);
    });

    it("rejects malformed ids with 404", async () => {
      const { a } = await login(A, "admin@a.test");
      expect((await a.get("/users/not-an-id")).status).toBe(404);
    });
  });

  describe("own profile", () => {
    it("updates name and preferences, and nothing else", async () => {
      const { a } = await login(A, "admin@a.test");
      const prefs = { weeklyGoal: 14, notify: { streak: false, club: true, review: true, digest: true } };
      const res = await a.patch("/auth/me").set("Origin", origin).send({ name: "Renamed Admin", prefs });
      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe("Renamed Admin");
      expect((await a.get("/auth/me")).body.user.prefs).toEqual(prefs);
      expect(res.body.user.role).toBe("admin");
    });

    it("rejects attempts to change role, email or invalid values", async () => {
      const { a } = await login(A, "admin@a.test");
      for (const bad of [{ role: "admin" }, { email: "x@y.test" }, { status: "active" }, {}, { name: "A" }, { prefs: { weeklyGoal: 1, notify: { streak: true, club: true, review: true, digest: true } } }]) {
        expect((await a.patch("/auth/me").set("Origin", origin).send(bad)).status).toBe(400);
      }
    });

    it("lets a student update themselves but not become admin", async () => {
      const { a: admin } = await login(A, "admin@a.test");
      await post(admin, "/users", { email: "me@a.test", name: "Me Student", role: "student", password: "Passw0rdOne" });
      const { a } = await login(A, "me@a.test");
      expect((await a.patch("/auth/me").set("Origin", origin).send({ name: "Me Renamed" })).status).toBe(200);
      expect((await a.patch("/auth/me").set("Origin", origin).send({ role: "admin" })).status).toBe(400);
      expect((await a.get("/auth/me")).body.user.role).toBe("student");
    });
  });

  describe("sessions", () => {
    it("logout ends the session", async () => {
      const { a } = await login(A, "admin@a.test");
      expect((await post(a, "/auth/logout", {})).status).toBe(204);
      expect((await a.get("/auth/me")).status).toBe(401);
    });

    it("disabling a user signs them out immediately", async () => {
      const { a: admin } = await login(A, "admin@a.test");
      const u = await post(admin, "/users", { email: "gone@a.test", name: "Gone Soon", role: "student", password: "Passw0rdOne" });
      const { a: victim } = await login(A, "gone@a.test");
      expect((await victim.get("/auth/me")).status).toBe(200);
      await admin.patch(`/users/${u.body.id}`).set("Origin", origin).send({ status: "disabled" });
      expect((await victim.get("/auth/me")).status).toBe(401);
      expect((await login(A, "gone@a.test")).res.status).toBe(401);
    });

    it("changing the password signs out other devices", async () => {
      const { a: admin } = await login(A, "admin@a.test");
      await post(admin, "/users", { email: "pw@a.test", name: "Pw Change", role: "student", password: "Passw0rdOne" });
      const { a: phone } = await login(A, "pw@a.test");
      const { a: laptop } = await login(A, "pw@a.test");
      expect((await post(laptop, "/auth/password", { current: "wrong", next: "NewPassw0rd2" })).status).toBe(400);
      expect((await post(laptop, "/auth/password", { current: "Passw0rdOne", next: "NewPassw0rd2" })).status).toBe(204);
      expect((await laptop.get("/auth/me")).status).toBe(200);
      expect((await phone.get("/auth/me")).status).toBe(401);
      expect((await login(A, "pw@a.test", "NewPassw0rd2")).res.status).toBe(200);
    });

    it("expires idle sessions", async () => {
      const { a } = await login(A, "admin@a.test");
      await db.sessions.updateMany({}, { $set: { lastSeenAt: new Date(Date.now() - 3 * 3600_000) } });
      expect((await a.get("/auth/me")).status).toBe(401);
    });
  });
});
