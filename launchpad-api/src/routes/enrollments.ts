import { Router } from "express";
import { z } from "zod";
import { toObjectId, type Course, type Database, type Enrollment, type Lesson } from "../db.js";
import { AppError, notFound } from "../lib/errors.js";
import { publicCourse } from "../lib/content.js";
import { issueCertificate } from "../lib/course-sync.js";
import { addDays, bestStreakOf, dayKey, percent, streakOf, weekdayOf } from "../lib/progress.js";
import { parse } from "../lib/validate.js";
import { requireAuth } from "../middleware/session.js";

const ids = (e: Enrollment) => new Set(e.completed.map(String));

const view = (e: Enrollment, c: Course, lessons: Lesson[] = []) => {
  const done = ids(e);
  const next = lessons.find((l) => !done.has(String(l._id)));
  return {
    courseId: String(e.courseId),
    course: publicCourse(c),
    completed: [...done],
    progress: percent(done.size, c.lessons),
    enrolledAt: e.enrolledAt,
    lastActivityAt: e.lastActivityAt,
    completedAt: e.completedAt,
    nextLesson: next ? { id: String(next._id), title: next.title, position: lessons.indexOf(next) + 1 } : null,
  };
};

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

  const lessonsOf = (tenantId: Course["tenantId"], courseIds: Course["_id"][]) =>
    db.lessons.find({ tenantId, courseId: { $in: courseIds } }).sort({ order: 1 }).toArray();

  r.get("/mine", async (req, res) => {
    const me = req.auth!.user;
    const rows = await db.enrollments.find({ tenantId: me.tenantId, userId: me._id, leftAt: null }).sort({ lastActivityAt: -1 }).toArray();
    const courses = await db.courses.find({ tenantId: me.tenantId, status: "published", _id: { $in: rows.map((e) => e.courseId) } }).toArray();
    const byId = new Map(courses.map((c) => [String(c._id), c]));
    const lessons = await lessonsOf(me.tenantId, courses.map((c) => c._id));
    const items = rows.flatMap((e) => {
      const c = byId.get(String(e.courseId));
      return c ? [view(e, c, lessons.filter((l) => String(l.courseId) === String(c._id)))] : [];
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
    const tracks = new Set<string>();
    for (const e of rows) {
      const c = byId.get(String(e.courseId));
      if (!c || c.status !== "published") continue;
      // Leaving a course keeps what the member already finished.
      lessonsCompleted += e.completed.length;
      if (e.completedAt) coursesCompleted++;
      if (e.leftAt) continue;
      tracks.add(c.track);
      if (!e.completedAt) active++;
    }
    const days = await db.activity.find({ tenantId: me.tenantId, userId: me._id, day: { $gte: addDays(today, -400) } }).toArray();
    const set = new Set(days.filter((d) => d.lessons > 0).map((d) => d.day));
    const byDay = new Map(days.map((d) => [d.day, d]));
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i - 6);
      return { day, label: weekdayOf(day), hours: Math.round(((byDay.get(day)?.minutes ?? 0) / 60) * 10) / 10 };
    });
    const [projectsApproved, certificates] = await Promise.all([
      db.submissions.countDocuments({ tenantId: me.tenantId, userId: me._id, status: "approved" }),
      db.certificates.countDocuments({ tenantId: me.tenantId, userId: me._id }),
    ]);
    const totalMinutes = days.reduce((s, d) => s + d.minutes, 0);
    res.json({
      streak: streakOf(set, today),
      bestStreak: bestStreakOf(set),
      hours: Math.round((totalMinutes / 60) * 10) / 10,
      lessonsCompleted,
      coursesCompleted,
      active,
      projectsApproved,
      certificates,
      tracks: [...tracks],
      week,
      days: days.filter((d) => d.lessons > 0 && d.day >= addDays(today, -370)).map((d) => ({ date: d.day, count: d.lessons })).sort((a, b) => a.date.localeCompare(b.date)),
    });
  });

  r.post("/", async (req, res) => {
    const me = req.auth!.user;
    const { courseId } = parse(z.object({ courseId: z.string().min(1) }).strict(), req.body);
    const course = await publishedCourse(me.tenantId, courseId);
    if (course.lessons < 1) throw new AppError(409, "This course has no lessons yet");
    const now = new Date();
    const key = { tenantId: me.tenantId, userId: me._id, courseId: course._id };
    const before = await db.enrollments.findOne(key);
    if (before?.leftAt) await db.enrollments.updateOne(key, { $set: { leftAt: null, lastActivityAt: now } });
    const doc = await db.enrollments.findOneAndUpdate(
      key,
      { $setOnInsert: { ...key, completed: [], credited: [], enrolledAt: now, lastActivityAt: now, completedAt: null, leftAt: null } },
      { upsert: true, returnDocument: "after" },
    );
    res.status(before ? 200 : 201).json(view(doc!, course, await lessonsOf(me.tenantId, [course._id])));
  });

  // One course with its lessons, for the course page.
  r.get("/:courseId", async (req, res) => {
    const me = req.auth!.user;
    const course = await publishedCourse(me.tenantId, req.params.courseId);
    const e = await db.enrollments.findOne({ tenantId: me.tenantId, userId: me._id, courseId: course._id, leftAt: null });
    if (!e) throw notFound();
    const lessons = await lessonsOf(me.tenantId, [course._id]);
    const done = ids(e);
    res.json({
      ...view(e, course, lessons),
      lessons: lessons.map((l) => ({ id: String(l._id), title: l.title, minutes: l.minutes, order: l.order, done: done.has(String(l._id)) })),
    });
  });

  r.delete("/:courseId", async (req, res) => {
    const me = req.auth!.user;
    const id = toObjectId(req.params.courseId);
    if (!id) throw notFound();
    // Leaving keeps progress, lessons done and certificates. Joining again restores them.
    const { matchedCount } = await db.enrollments.updateOne({ tenantId: me.tenantId, userId: me._id, courseId: id, leftAt: null }, { $set: { leftAt: new Date() } });
    if (!matchedCount) throw notFound();
    res.status(204).end();
  });

  async function lessonParams(req: { params: Record<string, unknown>; auth?: { user: { tenantId: Course["tenantId"]; _id: Course["_id"] } } }) {
    const me = req.auth!.user;
    const course = await publishedCourse(me.tenantId, req.params.courseId);
    const lessonId = toObjectId(req.params.lessonId);
    const lesson = lessonId && (await db.lessons.findOne({ _id: lessonId, tenantId: me.tenantId, courseId: course._id }));
    if (!lesson) throw notFound();
    return { me, course, lesson };
  }

  r.post("/:courseId/lessons/:lessonId", async (req, res) => {
    const { me, course, lesson } = await lessonParams(req);
    const now = new Date();
    const key = { tenantId: me.tenantId, userId: me._id, courseId: course._id, leftAt: null };
    // Only a lesson that was not done before counts toward activity.
    const added = await db.enrollments.findOneAndUpdate({ ...key, completed: { $ne: lesson._id } }, { $addToSet: { completed: lesson._id }, $set: { lastActivityAt: now } }, { returnDocument: "after" });
    let doc = added ?? (await db.enrollments.findOne(key));
    if (!doc) throw notFound();
    if (added) {
      if (course.lessons > 0 && added.completed.length >= course.lessons && !added.completedAt) {
        doc = (await db.enrollments.findOneAndUpdate(key, { $set: { completedAt: now } }, { returnDocument: "after" }))!;
        await issueCertificate(db, me.tenantId, me._id, course);
      }
      const credit = await db.enrollments.updateOne({ ...key, credited: { $ne: lesson._id } }, { $addToSet: { credited: lesson._id } });
      if (credit.modifiedCount === 1) {
        await db.activity.updateOne({ tenantId: me.tenantId, userId: me._id, day: dayKey(now) }, { $inc: { lessons: 1, minutes: lesson.minutes } }, { upsert: true });
      }
    }
    res.json(view(doc, course, await lessonsOf(me.tenantId, [course._id])));
  });

  r.delete("/:courseId/lessons/:lessonId", async (req, res) => {
    const { me, course, lesson } = await lessonParams(req);
    const doc = await db.enrollments.findOneAndUpdate(
      { tenantId: me.tenantId, userId: me._id, courseId: course._id, leftAt: null },
      { $pull: { completed: lesson._id }, $set: { completedAt: null } },
      { returnDocument: "after" },
    );
    if (!doc) throw notFound();
    res.json(view(doc, course, await lessonsOf(me.tenantId, [course._id])));
  });

  return r;
}
