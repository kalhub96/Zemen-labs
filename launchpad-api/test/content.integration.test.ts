import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, type Database } from "../src/db.js";

// Runs only when a real MongoDB is available (docker compose or CI).
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const BOOT = "b".repeat(30);

describe.skipIf(!uri)("Lessons, roadmaps, announcements and project progress", () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;
  const run = Date.now().toString(36);
  const A = `ca-${run}`;
  const B = `cb-${run}`;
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
  const newCourse = async (a: Agent, title: string) =>
    (await send(a, "post", "/courses", { title, summary: "A course used by the content tests.", track: "Full Stack", difficulty: "Beginner", format: "Text" })).body.id as string;
  async function publish(a: Agent, title: string) {
    const id = await newCourse(a, title);
    await send(a, "post", `/courses/${id}/lessons`, { title: "Only lesson" });
    expect((await send(a, "patch", `/courses/${id}`, { status: "published" })).status).toBe(200);
    return id;
  }
  let admin: Agent;
  let adminB: Agent;

  beforeAll(async () => {
    const cfg = loadConfig({ NODE_ENV: "test", MONGODB_URI: uri!, MONGODB_DB: `zemen_cnt_${run}`, PASSWORD_PEPPER: "p".repeat(40), BOOTSTRAP_TOKEN: BOOT, WEB_ORIGIN: origin } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    app = createApp(db, cfg);
    for (const [slug, email] of [[A, "admin@ca.test"], [B, "admin@cb.test"]]) {
      const res = await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug, name: slug, admin: { email, name: "Admin User", password: "Passw0rdOne" } });
      expect(res.status).toBe(201);
    }
    admin = await login(A, "admin@ca.test");
    adminB = await login(B, "admin@cb.test");
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  describe("lessons", () => {
    it("lets an admin add, edit, reorder and delete lessons, keeping totals in step", async () => {
      const id = await newCourse(admin, "Lesson admin course");
      const a = (await send(admin, "post", `/courses/${id}/lessons`, { title: "First", minutes: 30 })).body;
      const b = (await send(admin, "post", `/courses/${id}/lessons`, { title: "Second", minutes: 30 })).body;
      expect([a.order, b.order]).toEqual([1, 2]);
      expect((await admin.get(`/courses/${id}`)).body).toMatchObject({ lessons: 2, hours: 1 });
      expect((await send(admin, "patch", `/courses/${id}/lessons/${a.id}`, { title: "First renamed", minutes: 60 })).body.title).toBe("First renamed");
      expect((await admin.get(`/courses/${id}`)).body.hours).toBe(1.5);
      const moved = await send(admin, "post", `/courses/${id}/lessons/${b.id}/move`, { direction: "up" });
      expect(moved.body.items.map((l: { title: string }) => l.title)).toEqual(["Second", "First renamed"]);
      expect((await send(admin, "post", `/courses/${id}/lessons/${b.id}/move`, { direction: "up" })).body.items[0].title).toBe("Second"); // already first
      expect((await send(admin, "delete", `/courses/${id}/lessons/${a.id}`)).status).toBe(204);
      expect((await admin.get(`/courses/${id}`)).body).toMatchObject({ lessons: 1, hours: 0.5 });
    });

    it("validates input and keeps published courses non empty", async () => {
      const id = await publish(admin, "Published with one lesson");
      expect((await send(admin, "post", `/courses/${id}/lessons`, { title: "x" })).status).toBe(400);
      expect((await send(admin, "post", `/courses/${id}/lessons`, { title: "Good title", minutes: 0 })).status).toBe(400);
      expect((await send(admin, "post", `/courses/${id}/lessons`, { title: "Good title", order: 5 })).status).toBe(400);
      const [only] = (await admin.get(`/courses/${id}/lessons`)).body.items;
      expect((await send(admin, "delete", `/courses/${id}/lessons/${only.id}`)).status).toBe(409);
    });

    it("hides lesson text from members who have not enrolled", async () => {
      const id = await publish(admin, "Members read lessons");
      const [only] = (await admin.get(`/courses/${id}/lessons`)).body.items;
      const s = await member(A, "l@ca.test");
      const outline = await s.get(`/courses/${id}/lessons`);
      expect(outline.body.items[0].body).toBeUndefined();
      expect((await s.get(`/courses/${id}/lessons/${only.id}`)).status).toBe(403);
      expect((await send(s, "post", `/courses/${id}/lessons`, { title: "Sneaky" })).status).toBe(403);
      await send(s, "post", "/enrollments", { courseId: id });
      const read = await s.get(`/courses/${id}/lessons/${only.id}`);
      expect(read.status).toBe(200);
      expect(read.body).toMatchObject({ position: 1, total: 1, prevId: null, nextId: null });
    });

    it("keeps lessons inside their club", async () => {
      const id = await newCourse(admin, "Club A only");
      expect((await adminB.get(`/courses/${id}/lessons`)).status).toBe(404);
      expect((await send(adminB, "post", `/courses/${id}/lessons`, { title: "Intruder" })).status).toBe(404);
    });
  });

  describe("roadmaps", () => {
    it("lets an admin build a roadmap and members see per person state", async () => {
      const course1 = await publish(admin, "Roadmap course one");
      const course2 = await publish(admin, "Roadmap course two");
      const created = await send(admin, "post", "/roadmaps", { title: "Full Stack Path", track: "Full Stack", status: "published" });
      expect(created.status).toBe(201);
      const rid = created.body.id;
      expect((await send(admin, "post", `/roadmaps/${rid}/nodes`, { name: "x", stage: "Beginner", difficulty: "Easy", time: "1 week" })).status).toBe(400);
      expect((await send(admin, "post", `/roadmaps/${rid}/nodes`, { name: "Basics", stage: "Beginner", difficulty: "Easy", time: "1 week", courseId: "bad" })).status).toBe(400);
      const n1 = await send(admin, "post", `/roadmaps/${rid}/nodes`, { name: "Basics", stage: "Beginner", difficulty: "Easy", time: "1 week", courseId: course1 });
      expect(n1.status).toBe(201);
      await send(admin, "post", `/roadmaps/${rid}/nodes`, { name: "Next level", stage: "Intermediate", difficulty: "Medium", time: "2 weeks", courseId: course2 });
      await send(admin, "post", `/roadmaps/${rid}/nodes`, { name: "Coming soon topic", stage: "Advanced", difficulty: "Hard", time: "3 weeks" });

      const s = await member(A, "r@ca.test");
      const fresh = (await s.get(`/roadmaps/${rid}`)).body;
      expect(fresh.nodes.map((n: { state: string }) => n.state)).toEqual(["available", "locked", "soon"]);
      expect(fresh).toMatchObject({ topics: 2, done: 0, progress: 0 });

      await send(s, "post", "/enrollments", { courseId: course1 });
      expect((await s.get(`/roadmaps/${rid}`)).body.nodes[0].state).toBe("in-progress");
      const [lesson] = (await admin.get(`/courses/${course1}/lessons`)).body.items;
      await send(s, "post", `/enrollments/${course1}/lessons/${lesson.id}`);
      const after = (await s.get(`/roadmaps/${rid}`)).body;
      expect(after.nodes.map((n: { state: string }) => n.state)).toEqual(["completed", "available", "soon"]);
      expect(after).toMatchObject({ topics: 2, done: 1, progress: 50 });
      const list = (await s.get("/roadmaps")).body.items.find((i: { id: string }) => i.id === rid);
      expect(list).toMatchObject({ done: 1, stagesCompleted: 1 });
      expect(list.next.name).toBe("Next level");

      // Someone else starts from zero.
      const t = await member(A, "r2@ca.test");
      expect((await t.get(`/roadmaps/${rid}`)).body.done).toBe(0);
    });

    it("edits, reorders and deletes topics, and hides drafts from members", async () => {
      const created = await send(admin, "post", "/roadmaps", { title: "Draft path", track: "Cybersecurity" });
      const rid = created.body.id;
      expect(created.body.status).toBe("draft");
      const mk = async (name: string) => (await send(admin, "post", `/roadmaps/${rid}/nodes`, { name, stage: "Beginner", difficulty: "Easy", time: "1 week" })).body.nodes.find((n: { name: string }) => n.name === name).id;
      const a = await mk("Alpha");
      const b = await mk("Beta");
      const moved = await send(admin, "post", `/roadmaps/${rid}/nodes/${b}/move`, { direction: "up" });
      expect(moved.body.nodes.map((n: { name: string }) => n.name)).toEqual(["Beta", "Alpha"]);
      expect((await send(admin, "patch", `/roadmaps/${rid}/nodes/${a}`, { name: "Alpha two", objectives: ["Learn one thing"] })).body.nodes[1]).toMatchObject({ name: "Alpha two", objectives: ["Learn one thing"] });
      expect((await send(admin, "patch", `/roadmaps/${rid}/nodes/missing`, { name: "Nope here" })).status).toBe(404);
      const s = await member(A, "d@ca.test");
      expect((await s.get(`/roadmaps/${rid}`)).status).toBe(404);
      expect((await s.get("/roadmaps")).body.items.some((i: { id: string }) => i.id === rid)).toBe(false);
      expect((await send(s, "post", "/roadmaps", { title: "Student path", track: "Full Stack" })).status).toBe(403);
      expect((await send(admin, "delete", `/roadmaps/${rid}/nodes/${a}`)).body.nodes).toHaveLength(1);
      expect((await send(admin, "patch", `/roadmaps/${rid}`, { status: "published" })).body.status).toBe("published");
      expect((await s.get(`/roadmaps/${rid}`)).status).toBe(200);
      expect((await send(admin, "delete", `/roadmaps/${rid}`)).status).toBe(204);
    });

    it("rejects courses from another club and clears links when a course is deleted", async () => {
      const foreign = await publish(adminB, "Club B course");
      const own = await publish(admin, "Club A course to delete");
      const rid = (await send(admin, "post", "/roadmaps", { title: "Link test", track: "Full Stack", status: "published" })).body.id;
      expect((await send(admin, "post", `/roadmaps/${rid}/nodes`, { name: "Foreign", stage: "Beginner", difficulty: "Easy", time: "1 week", courseId: foreign })).status).toBe(400);
      await send(admin, "post", `/roadmaps/${rid}/nodes`, { name: "Linked", stage: "Beginner", difficulty: "Easy", time: "1 week", courseId: own });
      await send(admin, "delete", `/courses/${own}`);
      const node = (await admin.get(`/roadmaps/${rid}`)).body.nodes[0];
      expect(node.courseId).toBeNull();
      expect(node.state).toBe("soon");
      expect((await adminB.get(`/roadmaps/${rid}`)).status).toBe(404);
    });
  });

  describe("announcements", () => {
    it("lets admins post, pin, edit and delete while members only read", async () => {
      const a = await send(admin, "post", "/announcements", { title: "Old news", body: "Something from before." });
      expect(a.status).toBe(201);
      const b = await send(admin, "post", "/announcements", { title: "Pinned notice", body: "Read this first.", pinned: true });
      const s = await member(A, "n@ca.test");
      const list = await s.get("/announcements");
      expect(list.body.items[0].title).toBe("Pinned notice");
      expect(list.body.items[0].author).toBe("Admin User");
      expect((await send(s, "post", "/announcements", { title: "Student post", body: "Not allowed." })).status).toBe(403);
      expect((await send(admin, "post", "/announcements", { title: "x", body: "y" })).status).toBe(400);
      expect((await send(admin, "patch", `/announcements/${a.body.id}`, { pinned: true })).body.pinned).toBe(true);
      expect((await send(admin, "delete", `/announcements/${b.body.id}`)).status).toBe(204);
      expect((await adminB.get("/announcements")).body.items.every((i: { id: string }) => i.id !== a.body.id)).toBe(true);
      expect((await send(adminB, "delete", `/announcements/${a.body.id}`)).status).toBe(404);
    });
  });

  describe("project progress", () => {
    it("starts empty and saves only the member's own checklist", async () => {
      const s = await member(A, "p@ca.test");
      expect((await s.get("/project-progress/task-manager")).body).toEqual({ milestones: [], tasks: null });
      const saved = await send(s, "put", "/project-progress/task-manager", { milestones: ["m1", "m1"], tasks: [{ id: "t1", text: "Create the repo", done: true }] });
      expect(saved.body.milestones).toEqual(["m1"]);
      expect((await s.get("/project-progress/task-manager")).body.tasks[0].done).toBe(true);
      const other = await member(A, "p2@ca.test");
      expect((await other.get("/project-progress/task-manager")).body).toEqual({ milestones: [], tasks: null });
      expect((await s.get("/project-progress/unknown")).status).toBe(404);
      expect((await send(s, "put", "/project-progress/task-manager", { milestones: [], tasks: [{ id: "t", text: "", done: false }] })).status).toBe(400);
    });
  });
});
