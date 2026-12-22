import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, type Database } from "../src/db.js";

// Runs only when a real MongoDB is available (docker compose or CI).
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const BOOT = "b".repeat(30);

describe.skipIf(!uri)("Enrollments, lessons and certificates", () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;
  const run = Date.now().toString(36);
  const A = `ea-${run}`;
  const B = `eb-${run}`;
  type Agent = ReturnType<typeof request.agent>;
  const send = (a: Agent, method: "post" | "patch" | "put" | "delete", url: string, body?: object) => a[method](url).set("Origin", origin).send(body);
  async function login(slug: string, email: string) {
    const a = request.agent(app);
    expect((await send(a, "post", "/auth/login", { tenant: slug, email, password: "Passw0rdOne" })).status).toBe(200);
    return a;
  }
  async function member(slug: string, email: string) {
    expect((await send(request.agent(app), "post", "/auth/register", { tenant: slug, email, name: "Some Student", password: "Passw0rdOne" })).status).toBe(201);
    return login(slug, email);
  }
  /** A published course with `n` lessons of 20 minutes. */
  async function publish(admin: Agent, n: number, title = "Intro to Testing") {
    const c = await send(admin, "post", "/courses", { title, summary: "Write your first unit and integration tests.", track: "Full Stack", difficulty: "Beginner", format: "Text", skills: ["Unit tests", "Mocks"] });
    expect(c.status).toBe(201);
    const lessons: string[] = [];
    for (let i = 1; i <= n; i++) lessons.push((await send(admin, "post", `/courses/${c.body.id}/lessons`, { title: `Lesson ${i}`, body: `Text ${i}`, minutes: 20 })).body.id);
    expect((await send(admin, "patch", `/courses/${c.body.id}`, { status: "published" })).status).toBe(200);
    return { id: c.body.id as string, lessons };
  }
  let admin: Agent;
  let course: { id: string; lessons: string[] };

  beforeAll(async () => {
    const cfg = loadConfig({ NODE_ENV: "test", MONGODB_URI: uri!, MONGODB_DB: `zemen_enr_${run}`, PASSWORD_PEPPER: "p".repeat(40), BOOTSTRAP_TOKEN: BOOT, WEB_ORIGIN: origin } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    app = createApp(db, cfg);
    for (const [slug, email] of [[A, "admin@ea.test"], [B, "admin@eb.test"]]) {
      const res = await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug, name: slug, admin: { email, name: "Admin User", password: "Passw0rdOne" } });
      expect(res.status).toBe(201);
    }
    admin = await login(A, "admin@ea.test");
    course = await publish(admin, 3);
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  it("derives lessons and hours from the lessons an admin adds", async () => {
    const c = await admin.get(`/courses/${course.id}`);
    expect(c.body.lessons).toBe(3);
    expect(c.body.hours).toBe(1);
  });

  it("enrolls once and lists the course at 0 percent with the next lesson", async () => {
    const s = await member(A, "a@ea.test");
    expect((await send(s, "post", "/enrollments", { courseId: course.id })).status).toBe(201);
    expect((await send(s, "post", "/enrollments", { courseId: course.id })).status).toBe(200);
    const mine = await s.get("/enrollments/mine");
    expect(mine.body.items).toHaveLength(1);
    expect(mine.body.items[0]).toMatchObject({ courseId: course.id, progress: 0, completed: [] });
    expect(mine.body.items[0].nextLesson.title).toBe("Lesson 1");
  });

  it("cannot enroll in drafts, unknown ids or another club's course", async () => {
    const s = await member(A, "b@ea.test");
    const draft = (await send(admin, "post", "/courses", { title: "Hidden draft", summary: "Not ready for members yet.", track: "Full Stack", difficulty: "Beginner", format: "Text" })).body.id;
    expect((await send(s, "post", "/enrollments", { courseId: draft })).status).toBe(404);
    expect((await send(s, "post", "/enrollments", { courseId: "nope" })).status).toBe(404);
    const other = await member(B, "x@eb.test");
    expect((await send(other, "post", "/enrollments", { courseId: course.id })).status).toBe(404);
  });

  it("completes lessons, rejects foreign lesson ids, finishes the course and issues one certificate", async () => {
    const s = await member(A, "c@ea.test");
    await send(s, "post", "/enrollments", { courseId: course.id });
    expect((await send(s, "post", `/enrollments/${course.id}/lessons/abc`)).status).toBe(404);
    const stranger = await publish(admin, 1, "Another course");
    expect((await send(s, "post", `/enrollments/${course.id}/lessons/${stranger.lessons[0]}`)).status).toBe(404);
    const one = await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[0]}`);
    expect(one.body.progress).toBe(33);
    expect((await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[0]}`)).body.completed).toHaveLength(1);
    await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[1]}`);
    expect((await s.get("/certificates/mine")).body.items).toHaveLength(0);
    const done = await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[2]}`);
    expect(done.body.progress).toBe(100);
    expect(done.body.completedAt).not.toBeNull();
    const certs = (await s.get("/certificates/mine")).body.items;
    expect(certs).toHaveLength(1);
    expect(certs[0]).toMatchObject({ title: "Intro to Testing", skills: ["Unit tests", "Mocks"], hours: 1 });
    expect(certs[0].credential).toMatch(/^ZL-\d{4}-[A-Z2-9]{6}$/);
    // Undo and redo keep the single certificate.
    const undone = await send(s, "delete", `/enrollments/${course.id}/lessons/${course.lessons[2]}`);
    expect(undone.body.progress).toBe(67);
    expect(undone.body.completedAt).toBeNull();
    await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[2]}`);
    expect((await s.get("/certificates/mine")).body.items).toHaveLength(1);
    expect((await s.get(`/certificates/${certs[0].id}`)).status).toBe(200);
    const other = await member(A, "d2@ea.test");
    expect((await other.get(`/certificates/${certs[0].id}`)).status).toBe(404);
  });

  it("shows the course page with lessons, and needs an enrollment first", async () => {
    const s = await member(A, "d@ea.test");
    expect((await s.get(`/enrollments/${course.id}`)).status).toBe(404);
    expect((await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[0]}`)).status).toBe(404);
    await send(s, "post", "/enrollments", { courseId: course.id });
    await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[1]}`);
    const page = await s.get(`/enrollments/${course.id}`);
    expect(page.body.lessons.map((l: { done: boolean }) => l.done)).toEqual([false, true, false]);
  });

  it("reports stats and does not let undo and redo farm activity", async () => {
    const s = await member(A, "e@ea.test");
    await send(s, "post", "/enrollments", { courseId: course.id });
    const [l1, l2] = course.lessons;
    await send(s, "post", `/enrollments/${course.id}/lessons/${l1}`);
    await send(s, "delete", `/enrollments/${course.id}/lessons/${l1}`);
    await send(s, "post", `/enrollments/${course.id}/lessons/${l1}`);
    await send(s, "post", `/enrollments/${course.id}/lessons/${l2}`);
    const { body } = await s.get("/enrollments/stats");
    expect(body).toMatchObject({ streak: 1, bestStreak: 1, lessonsCompleted: 2, active: 1, coursesCompleted: 0, certificates: 0, tracks: ["Full Stack"] });
    expect(body.hours).toBeCloseTo(0.7, 1);
    expect(body.week).toHaveLength(7);
    expect(body.days).toHaveLength(1);
    expect(body.days[0].count).toBe(2);
  });

  it("leaving keeps progress and joining again restores it", async () => {
    const s = await member(A, "g@ea.test");
    await send(s, "post", "/enrollments", { courseId: course.id });
    await send(s, "post", `/enrollments/${course.id}/lessons/${course.lessons[0]}`);
    expect((await send(s, "delete", `/enrollments/${course.id}`)).status).toBe(204);
    expect((await s.get("/enrollments/mine")).body.items.some((i: { courseId: string }) => i.courseId === course.id)).toBe(false);
    expect((await s.get(`/enrollments/${course.id}`)).status).toBe(404);
    expect((await s.get("/enrollments/stats")).body.lessonsCompleted).toBe(1);
    const back = await send(s, "post", "/enrollments", { courseId: course.id });
    expect(back.body.completed).toHaveLength(1);
    expect((await s.get("/enrollments/mine")).body.items.some((i: { courseId: string }) => i.courseId === course.id)).toBe(true);
  });

  it("unenrolls and removes enrollments and lessons when the course is deleted", async () => {
    const s = await member(A, "f@ea.test");
    await send(s, "post", "/enrollments", { courseId: course.id });
    expect((await send(s, "delete", `/enrollments/${course.id}`)).status).toBe(204);
    expect((await send(s, "delete", `/enrollments/${course.id}`)).status).toBe(404);
    const temp = await publish(admin, 1, "Temporary course");
    await send(s, "post", "/enrollments", { courseId: temp.id });
    expect((await send(admin, "delete", `/courses/${temp.id}`)).status).toBe(204);
    expect((await s.get("/enrollments/mine")).body.items.every((i: { courseId: string }) => i.courseId !== temp.id)).toBe(true);
    expect((await admin.get(`/courses/${temp.id}/lessons`)).status).toBe(404);
  });
});
