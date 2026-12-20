import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, toObjectId, type Database } from "../src/db.js";

// Runs only when a real MongoDB is available (docker compose or CI).
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const BOOT = "b".repeat(30);

const course = (over: object = {}) => ({
  title: "Intro to Testing",
  summary: "Write your first unit and integration tests.",
  track: "Full Stack",
  difficulty: "Beginner",
  format: "Text",
  ...over,
});
const mk = async (a: { post: (u: string) => { set: (k: string, v: string) => { send: (b?: object) => Promise<{ status: number; body: { id: string } }> } }; patch: (u: string) => { set: (k: string, v: string) => { send: (b?: object) => Promise<{ status: number; body: { id: string } }> } } }, over: { status?: string } & Record<string, unknown> = {}) => {
  const { status, ...rest } = over;
  const res = await a.post("/courses").set("Origin", origin).send(course(rest));
  if (res.status !== 201 || status !== "published") return res;
  await a.post(`/courses/${res.body.id}/lessons`).set("Origin", origin).send({ title: "Lesson one" });
  return a.patch(`/courses/${res.body.id}`).set("Origin", origin).send({ status: "published" });
};
const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
const event = (over: object = {}) => ({ title: "Git workshop", kind: "Workshop", startsAt: inHours(48), place: "Lab 2", ...over });

describe.skipIf(!uri)("Courses and events", () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;
  const run = Date.now().toString(36);
  const A = `ca-${run}`;
  const B = `cb-${run}`;
  type Agent = ReturnType<typeof request.agent>;
  const agent = () => request.agent(app);
  const send = (a: Agent, method: "post" | "patch" | "delete", url: string, body?: object) => a[method](url).set("Origin", origin).send(body);

  async function tenant(slug: string, email: string) {
    const res = await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug, name: slug, admin: { email, name: "Admin User", password: "Passw0rdOne" } });
    expect(res.status).toBe(201);
  }
  async function login(slug: string, email: string) {
    const a = agent();
    expect((await send(a, "post", "/auth/login", { tenant: slug, email, password: "Passw0rdOne" })).status).toBe(200);
    return a;
  }
  async function student(admin: Agent, slug: string, email: string) {
    await send(admin, "post", "/users", { email, name: "Some Student", role: "student", password: "Passw0rdOne" });
    return login(slug, email);
  }

  beforeAll(async () => {
    const cfg = loadConfig({ NODE_ENV: "test", MONGODB_URI: uri!, MONGODB_DB: `zemen_content_${run}`, PASSWORD_PEPPER: "p".repeat(40), BOOTSTRAP_TOKEN: BOOT, WEB_ORIGIN: origin } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    app = createApp(db, cfg);
    await tenant(A, "admin@ca.test");
    await tenant(B, "admin@cb.test");
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  describe("courses", () => {
    it("lets an admin create, read, update and delete", async () => {
      const admin = await login(A, "admin@ca.test");
      const created = await send(admin, "post", "/courses", course());
      expect(created.status).toBe(201);
      expect(created.body.status).toBe("draft");
      expect(created.body.author).toBe("Zemen Labs mentors");
      const id = created.body.id;

      expect((await admin.get(`/courses/${id}`)).body.title).toBe("Intro to Testing");
      expect((await send(admin, "patch", `/courses/${id}`, { status: "published" })).status).toBe(409); // no lessons yet
      await send(admin, "post", `/courses/${id}/lessons`, { title: "First lesson", minutes: 30 });
      const upd = await send(admin, "patch", `/courses/${id}`, { status: "published" });
      expect(upd.body.status).toBe("published");
      expect(upd.body.lessons).toBe(1);
      expect(upd.body.hours).toBe(0.5);
      expect(upd.body.title).toBe("Intro to Testing"); // untouched fields stay
      expect((await send(admin, "delete", `/courses/${id}`)).status).toBe(204);
      expect((await admin.get(`/courses/${id}`)).status).toBe(404);
    });

    it("validates input and rejects unknown fields", async () => {
      const admin = await login(A, "admin@ca.test");
      for (const bad of [course({ title: "ab" }), course({ track: "Nope" }), course({ hours: 5 }), course({ lessons: 3 }), course({ tenantId: "x" }), {}]) {
        expect((await send(admin, "post", "/courses", bad)).status).toBe(400);
      }
      expect((await send(admin, "post", "/courses", course({ status: "published" }))).status).toBe(409);
      const { body } = await send(admin, "post", "/courses", course());
      expect((await send(admin, "patch", `/courses/${body.id}`, {})).status).toBe(400);
      expect((await send(admin, "patch", `/courses/${body.id}`, { createdAt: "2020-01-01" })).status).toBe(400);
    });

    it("hides drafts from students and blocks their writes", async () => {
      const admin = await login(A, "admin@ca.test");
      const draft = await send(admin, "post", "/courses", course({ title: "Secret Draft Course" }));
      const live = await mk(admin, { title: "Visible Live Course", status: "published" });
      const s = await student(admin, A, "s1@ca.test");

      const list = await s.get("/courses?q=Course");
      expect(list.body.items.map((c: { title: string }) => c.title)).toEqual(["Visible Live Course"]);
      expect((await s.get(`/courses/${draft.body.id}`)).status).toBe(404);
      expect((await s.get(`/courses/${live.body.id}`)).status).toBe(200);
      expect((await send(s, "post", "/courses", course())).status).toBe(403);
      expect((await send(s, "patch", `/courses/${live.body.id}`, { title: "Hacked title" })).status).toBe(403);
      expect((await send(s, "delete", `/courses/${live.body.id}`)).status).toBe(403);

      const adminList = await admin.get("/courses?status=draft&q=Secret");
      expect(adminList.body.total).toBe(1);
    });

    it("filters by track and paginates", async () => {
      const admin = await login(A, "admin@ca.test");
      await mk(admin, { title: "Pen testing basics", track: "Cybersecurity", status: "published" });
      const sec = await admin.get("/courses?track=Cybersecurity&limit=1");
      expect(sec.body.items.length).toBe(1);
      expect(sec.body.items[0].track).toBe("Cybersecurity");
      expect(sec.body.limit).toBe(1);
      expect((await admin.get("/courses?limit=500")).status).toBe(400);
    });

    it("keeps each tenant's courses separate", async () => {
      const adminA = await login(A, "admin@ca.test");
      const adminB = await login(B, "admin@cb.test");
      const mine = await mk(adminB, { title: "Tenant B only course", status: "published" });
      expect((await adminA.get(`/courses/${mine.body.id}`)).status).toBe(404);
      expect((await send(adminA, "patch", `/courses/${mine.body.id}`, { title: "Stolen title" })).status).toBe(404);
      expect((await send(adminA, "delete", `/courses/${mine.body.id}`)).status).toBe(404);
      expect((await adminA.get("/courses?q=Tenant B only")).body.total).toBe(0);
      expect((await adminB.get(`/courses/${mine.body.id}`)).body.title).toBe("Tenant B only course");
    });

    it("answers 404 for malformed ids", async () => {
      const admin = await login(A, "admin@ca.test");
      expect((await admin.get("/courses/not-an-id")).status).toBe(404);
      expect((await send(admin, "delete", "/courses/not-an-id")).status).toBe(404);
    });
  });

  describe("events", () => {
    it("lets an admin create, update and delete", async () => {
      const admin = await login(A, "admin@ca.test");
      const created = await send(admin, "post", "/events", event({ capacity: 30, description: "Bring a laptop" }));
      expect(created.status).toBe(201);
      expect(created.body.going).toBe(0);
      expect(created.body.capacity).toBe(30);
      const id = created.body.id;
      const upd = await send(admin, "patch", `/events/${id}`, { place: "Main hall" });
      expect(upd.body.place).toBe("Main hall");
      expect(upd.body.title).toBe("Git workshop");
      expect((await send(admin, "delete", `/events/${id}`)).status).toBe(204);
      expect((await admin.get(`/events/${id}`)).status).toBe(404);
    });

    it("validates input", async () => {
      const admin = await login(A, "admin@ca.test");
      for (const bad of [event({ title: "x" }), event({ kind: "Party" }), event({ startsAt: "tomorrow" }), event({ capacity: 0 }), event({ extra: 1 }), {}]) {
        expect((await send(admin, "post", "/events", bad)).status).toBe(400);
      }
    });

    it("separates upcoming and past events", async () => {
      const admin = await login(A, "admin@ca.test");
      await send(admin, "post", "/events", event({ title: "Past meetup", startsAt: inHours(-48) }));
      await send(admin, "post", "/events", event({ title: "Future meetup", startsAt: inHours(72) }));
      const up = (await admin.get("/events")).body.items.map((e: { title: string }) => e.title);
      const past = (await admin.get("/events?when=past")).body.items.map((e: { title: string }) => e.title);
      expect(up).toContain("Future meetup");
      expect(up).not.toContain("Past meetup");
      expect(past).toContain("Past meetup");
    });

    it("blocks students from managing events", async () => {
      const admin = await login(A, "admin@ca.test");
      const s = await student(admin, A, "s2@ca.test");
      const e = await send(admin, "post", "/events", event());
      expect((await send(s, "post", "/events", event())).status).toBe(403);
      expect((await send(s, "patch", `/events/${e.body.id}`, { title: "Hacked event" })).status).toBe(403);
      expect((await send(s, "delete", `/events/${e.body.id}`)).status).toBe(403);
      expect((await s.get(`/events/${e.body.id}`)).status).toBe(200);
    });

    it("keeps each tenant's events separate", async () => {
      const adminA = await login(A, "admin@ca.test");
      const adminB = await login(B, "admin@cb.test");
      const e = await send(adminB, "post", "/events", event({ title: "Tenant B event" }));
      expect((await adminA.get(`/events/${e.body.id}`)).status).toBe(404);
      expect((await send(adminA, "post", `/events/${e.body.id}/rsvp`)).status).toBe(404);
      expect((await send(adminA, "delete", `/events/${e.body.id}`)).status).toBe(404);
    });
  });

  describe("RSVP", () => {
    it("counts each person once and lets them leave", async () => {
      const admin = await login(A, "admin@ca.test");
      const s = await student(admin, A, "s3@ca.test");
      const e = await send(admin, "post", "/events", event({ title: "RSVP test event" }));
      const url = `/events/${e.body.id}/rsvp`;

      const first = await send(s, "post", url);
      expect(first.body.going).toBe(1);
      expect(first.body.mine).toBe(true);
      expect((await send(s, "post", url)).body.going).toBe(1); // repeat does not double count
      expect((await send(admin, "post", url)).body.going).toBe(2);
      expect((await admin.get(`/events/${e.body.id}`)).body.mine).toBe(true);

      const left = await send(s, "delete", url);
      expect(left.body.going).toBe(1);
      expect(left.body.mine).toBe(false);
    });

    it("stops at capacity but lets existing guests stay", async () => {
      const admin = await login(A, "admin@ca.test");
      const s = await student(admin, A, "s4@ca.test");
      const e = await send(admin, "post", "/events", event({ title: "Tiny event", capacity: 1 }));
      const url = `/events/${e.body.id}/rsvp`;
      expect((await send(admin, "post", url)).body.full).toBe(true);
      expect((await send(s, "post", url)).status).toBe(409);
      expect((await send(admin, "post", url)).status).toBe(200); // already going
    });

    it("refuses RSVPs for events that already started", async () => {
      const admin = await login(A, "admin@ca.test");
      const e = await send(admin, "post", "/events", event({ title: "Old event", startsAt: inHours(-1) }));
      expect((await send(admin, "post", `/events/${e.body.id}/rsvp`)).status).toBe(409);
    });

    it("removes RSVPs when the event is deleted", async () => {
      const admin = await login(A, "admin@ca.test");
      const e = await send(admin, "post", "/events", event({ title: "Short lived event" }));
      await send(admin, "post", `/events/${e.body.id}/rsvp`);
      await send(admin, "delete", `/events/${e.body.id}`);
      expect(await db.rsvps.countDocuments({ eventId: toObjectId(e.body.id)! })).toBe(0);
    });
  });
});
