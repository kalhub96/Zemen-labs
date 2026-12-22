import { Router } from "express";
import { toObjectId, type Course, type Database } from "../db.js";
import { lessonCreate, lessonPatch, moveBody, publicLesson } from "../lib/content.js";
import { syncCourse } from "../lib/course-sync.js";
import { AppError, forbidden, notFound } from "../lib/errors.js";
import { parse } from "../lib/validate.js";
import { requireAuth, requireRole } from "../middleware/session.js";

// Mounted at /courses/:courseId/lessons
export function lessonsRouter(db: Database) {
  const r = Router({ mergeParams: true });
  r.use(requireAuth);

  async function courseOf(req: { params: Record<string, unknown>; auth?: { user: { tenantId: Course["tenantId"]; role: string } } }) {
    const me = req.auth!.user;
    const id = toObjectId(req.params.courseId);
    const course = id && (await db.courses.findOne({ _id: id, tenantId: me.tenantId, ...(me.role === "admin" ? {} : { status: "published" as const }) }));
    if (!course) throw notFound();
    return course;
  }

  // The outline. Members get titles only. Admins also get the text so they can edit it.
  r.get("/", async (req, res) => {
    const course = await courseOf(req);
    const isAdmin = req.auth!.user.role === "admin";
    const items = await db.lessons.find({ tenantId: course.tenantId, courseId: course._id }).sort({ order: 1 }).toArray();
    res.json({ items: items.map((l) => publicLesson(l, isAdmin)) });
  });

  // A lesson's text is for members who enrolled in the course, and for admins.
  r.get("/:lessonId", async (req, res) => {
    const me = req.auth!.user;
    const course = await courseOf(req);
    const id = toObjectId(req.params.lessonId);
    const lesson = id && (await db.lessons.findOne({ _id: id, tenantId: me.tenantId, courseId: course._id }));
    if (!lesson) throw notFound();
    if (me.role !== "admin" && !(await db.enrollments.findOne({ tenantId: me.tenantId, userId: me._id, courseId: course._id, leftAt: null }))) {
      throw forbidden();
    }
    const siblings = await db.lessons.find({ tenantId: me.tenantId, courseId: course._id }).sort({ order: 1 }).project<{ _id: Course["_id"] }>({ _id: 1 }).toArray();
    const at = siblings.findIndex((s) => String(s._id) === String(lesson._id));
    res.json({
      ...publicLesson(lesson, true),
      position: at + 1,
      total: siblings.length,
      prevId: at > 0 ? String(siblings[at - 1]!._id) : null,
      nextId: at < siblings.length - 1 ? String(siblings[at + 1]!._id) : null,
      course: { id: String(course._id), title: course.title },
    });
  });

  r.post("/", requireRole("admin"), async (req, res) => {
    const course = await courseOf(req);
    const body = parse(lessonCreate, req.body);
    const last = await db.lessons.find({ tenantId: course.tenantId, courseId: course._id }).sort({ order: -1 }).limit(1).toArray();
    const now = new Date();
    const doc = { ...body, tenantId: course.tenantId, courseId: course._id, order: (last[0]?.order ?? 0) + 1, createdAt: now, updatedAt: now };
    const { insertedId } = await db.lessons.insertOne(doc as never);
    await syncCourse(db, course.tenantId, course._id);
    res.status(201).json(publicLesson({ ...doc, _id: insertedId }, true));
  });

  r.patch("/:lessonId", requireRole("admin"), async (req, res) => {
    const course = await courseOf(req);
    const id = toObjectId(req.params.lessonId);
    if (!id) throw notFound();
    const body = parse(lessonPatch, req.body);
    const lesson = await db.lessons.findOneAndUpdate({ _id: id, tenantId: course.tenantId, courseId: course._id }, { $set: { ...body, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!lesson) throw notFound();
    if (body.minutes !== undefined) await syncCourse(db, course.tenantId, course._id);
    res.json(publicLesson(lesson, true));
  });

  // Swap with the neighbour above or below.
  r.post("/:lessonId/move", requireRole("admin"), async (req, res) => {
    const course = await courseOf(req);
    const id = toObjectId(req.params.lessonId);
    if (!id) throw notFound();
    const { direction } = parse(moveBody, req.body);
    const all = await db.lessons.find({ tenantId: course.tenantId, courseId: course._id }).sort({ order: 1 }).toArray();
    const at = all.findIndex((l) => String(l._id) === String(id));
    if (at < 0) throw notFound();
    const other = all[direction === "up" ? at - 1 : at + 1];
    const a = all[at];
    if (other && a) {
      await db.lessons.bulkWrite([
        { updateOne: { filter: { _id: a._id }, update: { $set: { order: other.order } } } },
        { updateOne: { filter: { _id: other._id }, update: { $set: { order: a.order } } } },
      ]);
    }
    const items = await db.lessons.find({ tenantId: course.tenantId, courseId: course._id }).sort({ order: 1 }).toArray();
    res.json({ items: items.map((l) => publicLesson(l, true)) });
  });

  r.delete("/:lessonId", requireRole("admin"), async (req, res) => {
    const course = await courseOf(req);
    const id = toObjectId(req.params.lessonId);
    if (!id) throw notFound();
    if (course.status === "published" && course.lessons <= 1) throw new AppError(409, "A published course needs at least one lesson");
    const { deletedCount } = await db.lessons.deleteOne({ _id: id, tenantId: course.tenantId, courseId: course._id });
    if (!deletedCount) throw notFound();
    await db.enrollments.updateMany({ tenantId: course.tenantId, courseId: course._id }, { $pull: { completed: id } });
    await syncCourse(db, course.tenantId, course._id);
    res.status(204).end();
  });

  return r;
}
