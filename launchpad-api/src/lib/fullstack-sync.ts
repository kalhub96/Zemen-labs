import type { ObjectId } from "mongodb";
import type { Database, Roadmap } from "../db.js";
import type { CourseContent } from "../content/types.js";
import { syncCourse } from "./course-sync.js";

type Videos = Record<string, { url: string; caption: string }>;

/** Puts the video after the first paragraph, before the first section heading. */
export function withVideo(body: string, video?: { url: string; caption: string }) {
  if (!video) return body;
  const line = `@video ${video.url} | ${video.caption}`;
  const at = body.search(/^## /m);
  return at < 0 ? `${body}\n\n${line}` : `${body.slice(0, at)}${line}\n\n${body.slice(at)}`;
}

export type NodePlan = [name: string, stage: "Beginner" | "Intermediate" | "Advanced" | "Professional", difficulty: "Easy" | "Medium" | "Hard", time: string, course: string | null, overview: string, objectives: string[]];

/**
 * Brings a club's Full Stack courses and roadmap in line with the packed content.
 * Safe to run again. Existing lessons keep their ids, so members keep their progress.
 */
export async function syncFullStack(db: Database, tenantId: ObjectId, content: CourseContent[], videos: Videos, roadmap: { title: string; summary: string; nodes: NodePlan[] } | null) {
  const now = new Date();
  const ids = new Map<string, ObjectId>();
  let added = 0;
  let updated = 0;

  for (const c of content) {
    const bodies = c.lessons.map((l, i) => withVideo(l.body, videos[`${c.title}#${i + 1}`]));
    let course = await db.courses.findOne({ tenantId, title: c.title });
    if (!course) {
      const { insertedId } = await db.courses.insertOne({
        tenantId, title: c.title, summary: c.summary, track: "Full Stack", difficulty: c.difficulty, format: c.format, skills: c.skills,
        author: "Zemen Labs mentors", status: "published", lessons: 0, hours: 0, createdAt: now, updatedAt: now,
      } as never);
      course = (await db.courses.findOne({ _id: insertedId }))!;
      added++;
    } else {
      await db.courses.updateOne({ _id: course._id, tenantId }, { $set: { summary: c.summary, difficulty: c.difficulty, format: c.format, skills: c.skills, updatedAt: now } });
      updated++;
    }
    ids.set(c.title, course._id);

    const existing = await db.lessons.find({ tenantId, courseId: course._id }).sort({ order: 1 }).toArray();
    for (let i = 0; i < c.lessons.length; i++) {
      const l = c.lessons[i]!;
      const row = existing[i];
      if (row) await db.lessons.updateOne({ _id: row._id }, { $set: { title: l.title, minutes: l.minutes, body: bodies[i]!, order: i + 1, updatedAt: now } });
      else await db.lessons.insertOne({ tenantId, courseId: course._id, title: l.title, minutes: l.minutes, body: bodies[i]!, order: i + 1, createdAt: now, updatedAt: now } as never);
    }
    const extra = existing.slice(c.lessons.length);
    if (extra.length) {
      const gone = extra.map((x) => x._id);
      await db.lessons.deleteMany({ _id: { $in: gone } });
      await db.enrollments.updateMany({ tenantId, courseId: course._id }, { $pull: { completed: { $in: gone }, credited: { $in: gone } } } as never);
    }
    await syncCourse(db, tenantId, course._id);
  }

  if (roadmap) {
    // A topic keeps pointing at its course even when that course has no packed content yet.
    const known = new Map((await db.courses.find({ tenantId }).project<{ _id: ObjectId; title: string }>({ title: 1 }).toArray()).map((c) => [c.title, c._id]));
    const nodes = roadmap.nodes.map(([name, stage, difficulty, time, courseTitle, overview, objectives], i) => ({
      id: `fs${String(i + 1).padStart(2, "0")}`.padEnd(12, "0"), name, stage, difficulty, time, overview, objectives,
      courseId: courseTitle ? (ids.get(courseTitle) ?? known.get(courseTitle) ?? null) : null,
    }));
    const found = await db.roadmaps.findOne({ tenantId, title: roadmap.title });
    if (found) await db.roadmaps.updateOne({ _id: found._id }, { $set: { summary: roadmap.summary, nodes, updatedAt: now } });
    else await db.roadmaps.insertOne({ tenantId, title: roadmap.title, track: "Full Stack", summary: roadmap.summary, status: "published", nodes, createdAt: now, updatedAt: now } as unknown as Roadmap);
  }
  return { added, updated, lessons: content.reduce((n, c) => n + c.lessons.length, 0) };
}
