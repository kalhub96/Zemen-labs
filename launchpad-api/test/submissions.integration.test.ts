import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, type Database } from "../src/db.js";

// Runs only when a real MongoDB is available (docker compose or CI).
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const BOOT = "b".repeat(30);
const sub = (over: object = {}) => ({ projectKey: "task-manager", repoUrl: "https://github.com/dawit/task-manager", ...over });

describe.skipIf(!uri)("Project submissions", () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;
  const run = Date.now().toString(36);
  const A = `sa-${run}`;
  const B = `sb-${run}`;
  type Agent = ReturnType<typeof request.agent>;
  const send = (a: Agent, method: "post" | "patch", url: string, body?: object) => a[method](url).set("Origin", origin).send(body);
  async function login(slug: string, email: string) {
    const a = request.agent(app);
    expect((await send(a, "post", "/auth/login", { tenant: slug, email, password: "Passw0rdOne" })).status).toBe(200);
    return a;
  }
  async function tenant(slug: string, email: string) {
    const res = await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug, name: slug, admin: { email, name: "Admin User", password: "Passw0rdOne" } });
    expect(res.status).toBe(201);
  }
  async function member(slug: string, email: string) {
    expect((await send(request.agent(app), "post", "/auth/register", { tenant: slug, email, name: "Some Student", password: "Passw0rdOne" })).status).toBe(201);
    return login(slug, email);
  }

  beforeAll(async () => {
    const cfg = loadConfig({ NODE_ENV: "test", MONGODB_URI: uri!, MONGODB_DB: `zemen_subs_${run}`, PASSWORD_PEPPER: "p".repeat(40), BOOTSTRAP_TOKEN: BOOT, WEB_ORIGIN: origin } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    app = createApp(db, cfg);
    await tenant(A, "admin@sa.test");
    await tenant(B, "admin@sb.test");
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  it("validates the submission", async () => {
    const s = await member(A, "v@sa.test");
    expect((await send(s, "post", "/submissions", sub({ repoUrl: "https://example.com/x" }))).status).toBe(400);
    expect((await send(s, "post", "/submissions", sub({ projectKey: "nope" }))).status).toBe(400);
    expect((await send(s, "post", "/submissions", sub({ liveUrl: "http://insecure.dev" }))).status).toBe(400);
  });

  it("lets a member submit once, resubmit and read their own", async () => {
    const s = await member(A, "m@sa.test");
    const first = await send(s, "post", "/submissions", sub());
    expect(first.status).toBe(201);
    expect(first.body.status).toBe("submitted");
    const again = await send(s, "post", "/submissions", sub({ notes: "Fixed the filter" }));
    expect(again.status).toBe(200);
    expect(again.body.id).toBe(first.body.id);
    const mine = await s.get("/submissions/mine");
    expect(mine.body.items).toHaveLength(1);
    expect(mine.body.items[0].notes).toBe("Fixed the filter");
  });

  it("keeps the review queue for admins and scoped to the club", async () => {
    const s = await member(A, "q@sa.test");
    await send(s, "post", "/submissions", sub());
    expect((await s.get("/submissions")).status).toBe(403);
    const admin = await login(A, "admin@sa.test");
    const list = await admin.get("/submissions");
    expect(list.status).toBe(200);
    expect(list.body.items.some((i: { member: { email: string } }) => i.member.email === "q@sa.test")).toBe(true);
    const other = await login(B, "admin@sb.test");
    expect((await other.get("/submissions")).body.total).toBe(0);
  });

  it("reviews: needs feedback to request changes, then approval locks it", async () => {
    const s = await member(A, "r@sa.test");
    const created = await send(s, "post", "/submissions", sub());
    const admin = await login(A, "admin@sa.test");
    const id = created.body.id;
    expect((await send(admin, "patch", `/submissions/${id}`, { status: "changes_requested" })).status).toBe(400);
    expect((await send(s, "patch", `/submissions/${id}`, { status: "approved" })).status).toBe(403);
    const changes = await send(admin, "patch", `/submissions/${id}`, { status: "changes_requested", feedback: "Add the README" });
    expect(changes.body.status).toBe("changes_requested");
    expect((await s.get("/submissions/mine")).body.items[0].feedback).toBe("Add the README");
    const resub = await send(s, "post", "/submissions", sub());
    expect(resub.body.status).toBe("submitted");
    expect(resub.body.feedback).toBe("");
    expect((await send(admin, "patch", `/submissions/${id}`, { status: "approved", feedback: "Great work" })).body.status).toBe("approved");
    expect((await send(s, "post", "/submissions", sub())).status).toBe(409);
    const otherAdmin = await login(B, "admin@sb.test");
    expect((await send(otherAdmin, "patch", `/submissions/${id}`, { status: "approved" })).status).toBe(404);
  });
});
