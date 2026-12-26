import type { ObjectId } from "mongodb";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { connect, type Database } from "../src/db.js";
import type { CourseContent } from "../src/content/types.js";
import { syncFullStack, withVideo } from "../src/lib/fullstack-sync.js";

const uri = process.env.TEST_MONGODB_URI;
const BOOT = "b".repeat(30);
const body = (t: string) => `Intro for ${t}.\n\n## Part\n\nText.`;
const course = (lessons: string[]): CourseContent => ({ track: "Full Stack", title: "Sync Course", summary: "A course used by the sync test.", difficulty: "Beginner", format: "Text", skills: ["A"], lessons: lessons.map((t) => ({ title: t, minutes: 30, body: body(t) })) });

describe("withVideo", () => {
  it("adds the video before the first section and leaves other text alone", () => {
    expect(withVideo("Intro.\n\n## A\n\nx", { url: "https://youtu.be/abcdefghijk", caption: "Cap" })).toBe("Intro.\n\n@video https://youtu.be/abcdefghijk | Cap\n\n## A\n\nx");
    expect(withVideo("No sections", undefined)).toBe("No sections");
    expect(withVideo("No sections", { url: "u", caption: "c" })).toBe("No sections\n\n@video u | c");
  });
});

describe.skipIf(!uri)("Full Stack sync", () => {
  let db: Database;
  const run = Date.now().toString(36);
  const T = `fs-${run}`;
  let tenantId: ObjectId;

  beforeAll(async () => {
    const cfg = loadConfig({ NODE_ENV: "test", MONGODB_URI: uri!, MONGODB_DB: `zemen_fs_${run}`, PASSWORD_PEPPER: "p".repeat(40), BOOTSTRAP_TOKEN: BOOT, WEB_ORIGIN: "http://localhost:3000" } as NodeJS.ProcessEnv);
    db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
    const app = createApp(db, cfg);
    expect((await request(app).post("/tenants").set("x-bootstrap-token", BOOT).send({ slug: T, name: T, admin: { email: `a@${T}.test`, name: "Admin User", password: "Passw0rdOne" } })).status).toBe(201);
    tenantId = (await db.tenants.findOne({ slug: T }))!._id;
  });
  afterAll(async () => {
    await db.db.dropDatabase();
    await db.client.close();
  });

  it("creates, updates in place keeping lesson ids, and removes extra lessons from progress", async () => {
    const plan = { title: "Sync Roadmap", summary: "Plan.", nodes: [["Topic", "Beginner", "Easy", "1 week", "Sync Course", "Overview", ["Goal"]]] as never };
    const first = await syncFullStack(db, tenantId, [course(["One", "Two", "Three"])], {}, plan);
    expect(first).toMatchObject({ added: 1, lessons: 3 });
    const c = (await db.courses.findOne({ tenantId, title: "Sync Course" }))!;
    expect(c).toMatchObject({ lessons: 3, hours: 1.5, status: "published" });
    const before = await db.lessons.find({ courseId: c._id }).sort({ order: 1 }).toArray();

    // A member finished lessons 1 and 3.
    const user = await db.users.findOne({ tenantId });
    await db.enrollments.insertOne({ tenantId, userId: user!._id, courseId: c._id, completed: [before[0]!._id, before[2]!._id], credited: [before[0]!._id, before[2]!._id], enrolledAt: new Date(), lastActivityAt: new Date(), completedAt: null } as never);

    const again = await syncFullStack(db, tenantId, [course(["One v2", "Two v2"])], { "Sync Course#1": { url: "https://youtu.be/abcdefghijk", caption: "Cap" } }, plan);
    expect(again).toMatchObject({ added: 0, updated: 1 });
    const after = await db.lessons.find({ courseId: c._id }).sort({ order: 1 }).toArray();
    expect(after.map((l) => l.title)).toEqual(["One v2", "Two v2"]);
    expect(String(after[0]!._id)).toBe(String(before[0]!._id));
    expect(after[0]!.body).toContain("@video https://youtu.be/abcdefghijk | Cap");
    expect((await db.courses.findOne({ _id: c._id }))!).toMatchObject({ lessons: 2, hours: 1 });
    const e = (await db.enrollments.findOne({ courseId: c._id }))!;
    expect(e.completed.map(String)).toEqual([String(before[0]!._id)]);

    const map = await db.roadmaps.find({ tenantId, title: "Sync Roadmap" }).toArray();
    expect(map).toHaveLength(1);
    expect(String(map[0]!.nodes[0]!.courseId)).toBe(String(c._id));
  });
});
