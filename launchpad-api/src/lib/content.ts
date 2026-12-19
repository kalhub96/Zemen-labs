import { z } from "zod";
import type { ClubEvent, Course } from "../db.js";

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
    hours: z.number().min(0.5).max(200),
    lessons: z.number().int().min(1).max(500),
    author: z.string().trim().min(2).max(80),
    status: z.enum(["draft", "published"]),
  })
  .strict();

export const courseCreate = courseBase.extend({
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
