import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, type Database } from "../src/db.js";

// Runs only when a real MongoDB is available (docker compose or CI).
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const BOOT = "b".repeat(30);
const course = (over: object = {}) => ({ title: "Intro to Testing", summary: "Write your first unit and integration tests.", track: "Full Stack", difficulty: "Beginner", format: "Text", hours: 4, lessons: 3, status: "published", ...over });

describe.skipIf(!uri)("Enrollments and progress", () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;
  const run = Date.now().toString(36);
  const A = `ea-${run}`;
  const B = `eb-${run}`;
  type Agent = ReturnType<typeof request.agent>;
  const send = (a: Agent, method: "post" | "patch" | "delete", url: string, body?: object) => a[method](url).set("Origin", origin).send(body);
  async function login(slug: string, email: string) {
    const a = request.agent(app);
    expect((await send(a, "post", "/auth/login", { tenant: slug, email, password: "Passw0rdOne" })).status).toBe(200);
    return a;
  }
  async function member(slug: string, email: string) {
    expect((await send(request.agent(app), "post", "/auth/register", { tenant: slug, email, name: "Some Student", password: "Passw0rdOne" })).status).toBe(201);
    return login(slug, email);
  }
  let admin: Agent;
  let courseId: string;

  beforeAll(async () => {
    const cfg = loadConfig({ NODE_ENV: "test", MONGODB_URI: uri!, MONGODB_DB: `zemen_enr_${run}`, PASSWORD_PEPPER: "p".repeat(40), BOOTSTRAP_TOKEN: BOOT, WEB_ORIGIN: origin } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    app = createApp(db, cfg);
    for (const [slug, email] of [[A, "admin@ea.test"], [B, "admin@eb.test"]]) {
      const res = await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug, name: slug, admin: { email, name: "Admin User", password: "Passw0rdOne" } });
      expect(res.status).toBe(201);
    }
    admin = await login(A, "admin@ea.test");
    courseId = (await send(admin, "post", "/courses", course())).body.id;
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  it("enrolls once and lists the course with 0 percent", async () => {
    const s = await member(A, "a@ea.test");
    const first = await send(s, "post", "/enrollments", { courseId });
    expect(first.status).toBe(201);
    expect((await send(s, "post", "/enrollments", { courseId })).status).toBe(200);
    const mine = await s.get("/enrollments/mine");
    expect(mine.body.items).toHaveLength(1);
    expect(mine.body.items[0]).toMatchObject({ courseId, progress: 0, completed: [] });
  });

  it("cannot enroll in drafts, unknown ids or another club's course", async () => {
    const s = await member(A, "b@ea.test");
    const draft = (await send(admin, "post", "/courses", course({ title: "Hidden draft", status: "draft" }))).body.id;
    expect((await send(s, "post", "/enrollments", { courseId: draft })).status).toBe(404);
    expect((await send(s, "post", "/enrollments", { courseId: "nope" })).status).toBe(404);
    const other = await member(B, "x@eb.test");
    expect((await send(other, "post", "/enrollments", { courseId })).status).toBe(404);
  });

  it("completes lessons, rejects bad numbers and finishes the course", async () => {
    const s = await member(A, "c@ea.test");
    await send(s, "post", "/enrollments", { courseId });
    expect((await send(s, "post", `/enrollments/${courseId}/lessons/0`)).status).toBe(404);
    expect((await send(s, "post", `/enrollments/${courseId}/lessons/4`)).status).toBe(404);
    expect((await send(s, "post", `/enrollments/${courseId}/lessons/abc`)).status).toBe(404);
    const one = await send(s, "post", `/enrollments/${courseId}/lessons/1`);
    expect(one.body.progress).toBe(33);
    expect((await send(s, "post", `/enrollments/${courseId}/lessons/1`)).body.completed).toEqual([1]);
    await send(s, "post", `/enrollments/${courseId}/lessons/2`);
    const done = await send(s, "post", `/enrollments/${courseId}/lessons/3`);
    expect(done.body.progress).toBe(100);
    expect(done.body.completedAt).not.toBeNull();
    const undone = await send(s, "delete", `/enrollments/${courseId}/lessons/3`);
    expect(undone.body.progress).toBe(67);
    expect(undone.body.completedAt).toBeNull();
  });

  it("needs an enrollment before completing a lesson", async () => {
    const s = await member(A, "d@ea.test");
    expect((await send(s, "post", `/enrollments/${courseId}/lessons/1`)).status).toBe(404);
  });

  it("reports stats and does not let undo and redo farm activity", async () => {
    const s = await member(A, "e@ea.test");
    await send(s, "post", "/enrollments", { courseId });
    await send(s, "post", `/enrollments/${courseId}/lessons/1`);
    await send(s, "delete", `/enrollments/${courseId}/lessons/1`);
    await send(s, "post", `/enrollments/${courseId}/lessons/1`);
    await send(s, "post", `/enrollments/${courseId}/lessons/2`);
    const { body } = await s.get("/enrollments/stats");
    expect(body.streak).toBe(1);
    expect(body.lessonsCompleted).toBe(2);
    expect(body.active).toBe(1);
    expect(body.coursesCompleted).toBe(0);
    expect(body.hours).toBeCloseTo(2.7, 1);
    expect(body.week).toHaveLength(7);
    expect(body.week[6].hours).toBeCloseTo(2.7, 1);
  });

  it("unenrolls and removes enrollments when the course is deleted", async () => {
    const s = await member(A, "f@ea.test");
    await send(s, "post", "/enrollments", { courseId });
    expect((await send(s, "delete", `/enrollments/${courseId}`)).status).toBe(204);
    expect((await send(s, "delete", `/enrollments/${courseId}`)).status).toBe(404);
    const temp = (await send(admin, "post", "/courses", course({ title: "Temporary course" }))).body.id;
    await send(s, "post", "/enrollments", { courseId: temp });
    expect((await send(admin, "delete", `/courses/${temp}`)).status).toBe(204);
    expect((await s.get("/enrollments/mine")).body.items).toHaveLength(0);
    expect(await db.enrollments.countDocuments({ courseId: { $exists: true }, completed: { $size: 0 }, userId: (await db.users.findOne({ email: "f@ea.test" }))!._id })).toBe(0);
  });
});
