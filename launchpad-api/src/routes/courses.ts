import { Router } from "express";
import { z } from "zod";
import { toObjectId, type Database } from "../db.js";
import { courseCreate, coursePatch, DIFFICULTIES, FORMATS, publicCourse, TRACKS } from "../lib/content.js";
import { AppError, notFound } from "../lib/errors.js";
import { parse } from "../lib/validate.js";
import { requireAuth, requireRole } from "../middleware/session.js";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function coursesRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  // Everyone signed in can read published courses. Only admins see drafts and can change anything.
  r.get("/", async (req, res) => {
    const q = parse(
      z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        q: z.string().trim().max(80).optional(),
        track: z.enum(TRACKS).optional(),
        difficulty: z.enum(DIFFICULTIES).optional(),
        format: z.enum(FORMATS).optional(),
        status: z.enum(["draft", "published", "all"]).optional(),
      }),
      req.query,
    );
    const me = req.auth!.user;
    const filter: Record<string, unknown> = { tenantId: me.tenantId };
    if (me.role !== "admin") filter.status = "published";
    else if (q.status && q.status !== "all") filter.status = q.status;
    if (q.track) filter.track = q.track;
    if (q.difficulty) filter.difficulty = q.difficulty;
    if (q.format) filter.format = q.format;
    if (q.q) filter.title = new RegExp(escapeRe(q.q), "i");
    const [items, total] = await Promise.all([
      db.courses.find(filter).sort({ createdAt: -1, _id: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).toArray(),
      db.courses.countDocuments(filter),
    ]);
    res.json({ items: items.map(publicCourse), page: q.page, limit: q.limit, total });
  });

  r.get("/:id", async (req, res) => {
    const id = toObjectId(req.params.id);
    const me = req.auth!.user;
    const course = id && (await db.courses.findOne({ _id: id, tenantId: me.tenantId, ...(me.role === "admin" ? {} : { status: "published" as const }) }));
    if (!course) throw notFound();
    res.json(publicCourse(course));
  });

  r.post("/", requireRole("admin"), async (req, res) => {
    const body = parse(courseCreate, req.body);
    const now = new Date();
    if (body.status === "published") throw new AppError(409, "Add at least one lesson before publishing");
    const doc = { ...body, hours: 0, lessons: 0, tenantId: req.auth!.user.tenantId, createdAt: now, updatedAt: now };
    const { insertedId } = await db.courses.insertOne(doc as never);
    res.status(201).json(publicCourse({ ...doc, _id: insertedId }));
  });

  r.patch("/:id", requireRole("admin"), async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const body = parse(coursePatch, req.body);
    if (body.status === "published") {
      const existing = await db.courses.findOne({ _id: id, tenantId: req.auth!.user.tenantId });
      if (!existing) throw notFound();
      if (existing.lessons < 1) throw new AppError(409, "Add at least one lesson before publishing");
    }
    const course = await db.courses.findOneAndUpdate(
      { _id: id, tenantId: req.auth!.user.tenantId },
      { $set: { ...body, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!course) throw notFound();
    res.json(publicCourse(course));
  });

  r.delete("/:id", requireRole("admin"), async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const { deletedCount } = await db.courses.deleteOne({ _id: id, tenantId: req.auth!.user.tenantId });
    if (!deletedCount) throw notFound();
    const scope = { tenantId: req.auth!.user.tenantId, courseId: id };
    await Promise.all([db.enrollments.deleteMany(scope), db.lessons.deleteMany(scope), db.roadmaps.updateMany({ tenantId: scope.tenantId }, { $set: { "nodes.$[n].courseId": null } }, { arrayFilters: [{ "n.courseId": id }] })]);
    res.status(204).end();
  });

  return r;
}
