import { z } from "zod";
import { STAGES, type Announcement, type ClubEvent, type Course, type Lesson } from "../db.js";

export const TRACKS = ["Full Stack", "AI and ML", "Cybersecurity"] as const;
export const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
export const FORMATS = ["Video", "Text", "Interactive"] as const;
export const KINDS = ["Workshop", "Hackathon", "Study session"] as const;

// Base shapes have no defaults, so a partial update can never reset a field by accident.
const courseBase = z
  .object({
    title: z.string().trim().min(3).max(120),
    summary: z.string().trim().min(10).max(500),
    track: z.enum(TRACKS),
    difficulty: z.enum(DIFFICULTIES),
    format: z.enum(FORMATS),
    skills: z.array(z.string().trim().min(1).max(40)).max(8),
    author: z.string().trim().min(2).max(80),
    status: z.enum(["draft", "published"]),
  })
  .strict();

export const courseCreate = courseBase.extend({
  skills: courseBase.shape.skills.default([]),
  author: courseBase.shape.author.default("Zemen Labs mentors"),
  status: courseBase.shape.status.default("draft"),
});
export const coursePatch = courseBase.partial().refine((b) => Object.keys(b).length > 0, "Nothing to update");

const isoDate = z
  .string()
  .datetime({ offset: true })
  .transform((s) => new Date(s));

const eventBase = z
  .object({
    title: z.string().trim().min(3).max(120),
    kind: z.enum(KINDS),
    startsAt: isoDate,
    place: z.string().trim().min(2).max(120),
    description: z.string().trim().max(1000),
    capacity: z.number().int().min(1).max(10000).nullable(),
  })
  .strict();

export const eventCreate = eventBase.extend({
  description: eventBase.shape.description.default(""),
  capacity: eventBase.shape.capacity.default(null),
});
export const eventPatch = eventBase.partial().refine((b) => Object.keys(b).length > 0, "Nothing to update");

export const publicCourse = (c: Course) => ({
  id: String(c._id),
  title: c.title,
  summary: c.summary,
  track: c.track,
  difficulty: c.difficulty,
  format: c.format,
  skills: c.skills ?? [],
  hours: c.hours,
  lessons: c.lessons,
  author: c.author,
  status: c.status,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

export const publicEvent = (e: ClubEvent, going: number, mine: boolean) => ({
  id: String(e._id),
  title: e.title,
  kind: e.kind,
  startsAt: e.startsAt,
  place: e.place,
  description: e.description,
  capacity: e.capacity,
  going,
  mine,
  full: e.capacity !== null && going >= e.capacity,
});

// Lessons, roadmaps and announcements.
export const lessonBase = z
  .object({
    title: z.string().trim().min(2).max(120),
    body: z.string().trim().max(20000),
    minutes: z.number().int().min(1).max(600),
  })
  .strict();
export const lessonCreate = lessonBase.extend({ body: lessonBase.shape.body.default(""), minutes: lessonBase.shape.minutes.default(20) });
export const lessonPatch = lessonBase.partial().refine((b) => Object.keys(b).length > 0, "Nothing to update");
export const moveBody = z.object({ direction: z.enum(["up", "down"]) }).strict();

const roadmapBase = z
  .object({
    title: z.string().trim().min(3).max(120),
    track: z.enum(TRACKS),
    summary: z.string().trim().max(500),
    status: z.enum(["draft", "published"]),
  })
  .strict();
export const roadmapCreate = roadmapBase.extend({ summary: roadmapBase.shape.summary.default(""), status: roadmapBase.shape.status.default("draft") });
export const roadmapPatch = roadmapBase.partial().refine((b) => Object.keys(b).length > 0, "Nothing to update");

const nodeBase = z
  .object({
    name: z.string().trim().min(2).max(80),
    stage: z.enum(STAGES),
    difficulty: z.enum(["Easy", "Medium", "Hard"]),
    time: z.string().trim().min(1).max(40),
    overview: z.string().trim().max(1000),
    objectives: z.array(z.string().trim().min(1).max(200)).max(8),
    courseId: z.string().min(1).nullable(),
  })
  .strict();
export const nodeCreate = nodeBase.extend({
  overview: nodeBase.shape.overview.default(""),
  objectives: nodeBase.shape.objectives.default([]),
  courseId: nodeBase.shape.courseId.default(null),
});
export const nodePatch = nodeBase.partial().refine((b) => Object.keys(b).length > 0, "Nothing to update");

const announcementBase = z
  .object({
    title: z.string().trim().min(3).max(120),
    body: z.string().trim().min(3).max(2000),
    pinned: z.boolean(),
  })
  .strict();
export const announcementCreate = announcementBase.extend({ pinned: announcementBase.shape.pinned.default(false) });
export const announcementPatch = announcementBase.partial().refine((b) => Object.keys(b).length > 0, "Nothing to update");

export const publicLesson = (l: Lesson, withBody: boolean) => ({
  id: String(l._id),
  title: l.title,
  minutes: l.minutes,
  order: l.order,
  ...(withBody ? { body: l.body } : {}),
});

export const publicAnnouncement = (a: Announcement, authorName: string) => ({
  id: String(a._id),
  title: a.title,
  body: a.body,
  pinned: a.pinned,
  author: authorName,
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
});
