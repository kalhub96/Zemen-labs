import { randomInt } from "node:crypto";
import type { ObjectId } from "mongodb";
import type { Course, Database } from "../db.js";

/** Keeps a course's lesson count and hours in step with its lessons. */
export async function syncCourse(db: Database, tenantId: ObjectId, courseId: ObjectId) {
  const rows = await db.lessons.find({ tenantId, courseId }).project<{ minutes: number }>({ minutes: 1 }).toArray();
  const minutes = rows.reduce((s, l) => s + l.minutes, 0);
  await db.courses.updateOne({ _id: courseId, tenantId }, { $set: { lessons: rows.length, hours: Math.round((minutes / 60) * 10) / 10, updatedAt: new Date() } });
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** Issues the certificate for a finished course once. Calling it again changes nothing. */
export async function issueCertificate(db: Database, tenantId: ObjectId, userId: ObjectId, course: Course) {
  const key = { tenantId, userId, courseId: course._id };
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await db.certificates.updateOne(
        key,
        { $setOnInsert: { ...key, title: course.title, skills: course.skills ?? [], hours: course.hours, credential: `ZL-${new Date().getUTCFullYear()}-${code()}`, issuedAt: new Date() } },
        { upsert: true },
      );
      return;
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
      if (await db.certificates.findOne(key)) return;
    }
  }
}
