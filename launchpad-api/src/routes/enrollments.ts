import { Router } from "express";
import { z } from "zod";
import { toObjectId, type Course, type Database, type Enrollment } from "../db.js";
import { notFound } from "../lib/errors.js";
import { publicCourse } from "../lib/content.js";
import { addDays, dayKey, percent, streakOf, weekdayOf } from "../lib/progress.js";
import { parse } from "../lib/validate.js";
import { requireAuth } from "../middleware/session.js";

const view = (e: Enrollment, c: Course) => ({
  courseId: String(e.courseId),
  course: publicCourse(c),
  completed: [...e.completed].sort((a, b) => a - b),
  progress: percent(e.completed.length, c.lessons),
  enrolledAt: e.enrolledAt,
  lastActivityAt: e.lastActivityAt,
  completedAt: e.completedAt,
});

export function enrollmentsRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  async function publishedCourse(tenantId: Course["tenantId"], id: unknown) {
    const _id = toObjectId(id);
    if (!_id) throw notFound();
    const course = await db.courses.findOne({ _id, tenantId, status: "published" });
    if (!course) throw notFound();
    return course;
  }

  r.get("/mine", async (req, res) => {
    const me = req.auth!.user;
    const rows = await db.enrollments.find({ tenantId: me.tenantId, userId: me._id }).sort({ lastActivityAt: -1 }).toArray();
    const courses = await db.courses.find({ tenantId: me.tenantId, status: "published", _id: { $in: rows.map((e) => e.courseId) } }).toArray();
    const byId = new Map(courses.map((c) => [String(c._id), c]));
    const items = rows.flatMap((e) => {
      const c = byId.get(String(e.courseId));
      return c ? [view(e, c)] : [];
    });
    res.json({ items });
  });

  r.get("/stats", async (req, res) => {
    const me = req.auth!.user;
    const today = dayKey(new Date());
    const rows = await db.enrollments.find({ tenantId: me.tenantId, userId: me._id }).toArray();
    const courses = await db.courses.find({ tenantId: me.tenantId, _id: { $in: rows.map((e) => e.courseId) } }).toArray();
    const byId = new Map(courses.map((c) => [String(c._id), c]));
    let lessonsCompleted = 0;
    let coursesCompleted = 0;
    let active = 0;
    for (const e of rows) {
      const c = byId.get(String(e.courseId));
      if (!c || c.status !== "published") continue;
      lessonsCompleted += e.completed.length;
      if (e.completedAt) coursesCompleted++;
      else active++;
    }
    const days = await db.activity.find({ tenantId: me.tenantId, userId: me._id, day: { $gte: addDays(today, -400) } }).toArray();
    const set = new Set(days.filter((d) => d.lessons > 0).map((d) => d.day));
    const byDay = new Map(days.map((d) => [d.day, d]));
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i - 6);
      return { day, label: weekdayOf(day), hours: Math.round(((byDay.get(day)?.minutes ?? 0) / 60) * 10) / 10 };
    });
    const projectsApproved = await db.submissions.countDocuments({ tenantId: me.tenantId, userId: me._id, status: "approved" });
    const totalMinutes = days.reduce((s, d) => s + d.minutes, 0);
    res.json({
      streak: streakOf(set, today),
      hours: Math.round((totalMinutes / 60) * 10) / 10,
      lessonsCompleted,
      coursesCompleted,
      active,
      projectsApproved,
      week,
    });
  });

  r.post("/", async (req, res) => {
    const me = req.auth!.user;
    const { courseId } = parse(z.object({ courseId: z.string().min(1) }).strict(), req.body);
    const course = await publishedCourse(me.tenantId, courseId);
    const now = new Date();
    const key = { tenantId: me.tenantId, userId: me._id, courseId: course._id };
    const before = await db.enrollments.findOne(key);
    const doc = await db.enrollments.findOneAndUpdate(
      key,
      { $setOnInsert: { ...key, completed: [], credited: [], enrolledAt: now, lastActivityAt: now, completedAt: null } },
      { upsert: true, returnDocument: "after" },
    );
    res.status(before ? 200 : 201).json(view(doc!, course));
  });

  r.delete("/:courseId", async (req, res) => {
    const me = req.auth!.user;
    const id = toObjectId(req.params.courseId);
    if (!id) throw notFound();
    const { deletedCount } = await db.enrollments.deleteOne({ tenantId: me.tenantId, userId: me._id, courseId: id });
    if (!deletedCount) throw notFound();
    res.status(204).end();
  });

  async function lessonParams(req: { params: Record<string, unknown>; auth?: { user: { tenantId: Course["tenantId"]; _id: Course["_id"] } } }) {
    const me = req.auth!.user;
    const course = await publishedCourse(me.tenantId, req.params.courseId);
    const n = Number(req.params.n);
    if (!Number.isInteger(n) || n < 1 || n > course.lessons) throw notFound();
    return { me, course, n };
  }

  r.post("/:courseId/lessons/:n", async (req, res) => {
    const { me, course, n } = await lessonParams(req);
    const now = new Date();
    const key = { tenantId: me.tenantId, userId: me._id, courseId: course._id };
    // Only a lesson that was not done before counts toward activity.
    const added = await db.enrollments.findOneAndUpdate({ ...key, completed: { $ne: n } }, { $addToSet: { completed: n }, $set: { lastActivityAt: now } }, { returnDocument: "after" });
    let doc = added ?? (await db.enrollments.findOne(key));
    if (!doc) throw notFound();
    if (added) {
      if (added.completed.length >= course.lessons && !added.completedAt) {
        doc = (await db.enrollments.findOneAndUpdate(key, { $set: { completedAt: now } }, { returnDocument: "after" }))!;
      }
      const credit = await db.enrollments.updateOne({ ...key, credited: { $ne: n } }, { $addToSet: { credited: n } });
      if (credit.modifiedCount === 1) {
        await db.activity.updateOne(
          { tenantId: me.tenantId, userId: me._id, day: dayKey(now) },
          { $inc: { lessons: 1, minutes: Math.round((course.hours * 60) / course.lessons) } },
          { upsert: true },
        );
      }
    }
    res.json(view(doc, course));
  });

  r.delete("/:courseId/lessons/:n", async (req, res) => {
    const { me, course, n } = await lessonParams(req);
    const doc = await db.enrollments.findOneAndUpdate(
      { tenantId: me.tenantId, userId: me._id, courseId: course._id },
      { $pull: { completed: n }, $set: { completedAt: null } },
      { returnDocument: "after" },
    );
    if (!doc) throw notFound();
    res.json(view(doc, course));
  });

  return r;
}
