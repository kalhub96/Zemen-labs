import { loadConfig } from "./config.js";
import { connect } from "./db.js";

// Usage: npm run seed -- smu-cs
// Adds the starter courses and events to a club. Skips anything the club already has.
const slug = process.argv[2];
if (!slug) {
  console.error("Usage: npm run seed -- <club-slug>");
  process.exit(1);
}

const cfg = loadConfig();
const db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
const tenant = await db.tenants.findOne({ slug });
if (!tenant) {
  console.error(`No club with slug "${slug}". Create it first with POST /tenants.`);
  await db.client.close();
  process.exit(1);
}

const now = new Date();
const c = (title: string, track: "Full Stack" | "AI and ML" | "Cybersecurity", difficulty: "Beginner" | "Intermediate" | "Advanced", format: "Video" | "Text" | "Interactive", hours: number, lessons: number, summary: string) => ({
  tenantId: tenant._id, title, summary, track, difficulty, format, hours, lessons,
  author: "Zemen Labs mentors", status: "published" as const, createdAt: now, updatedAt: now,
});

if ((await db.courses.countDocuments({ tenantId: tenant._id })) === 0) {
  await db.courses.insertMany([
    c("JavaScript Essentials", "Full Stack", "Beginner", "Interactive", 6, 24, "Variables, functions, arrays, objects and the DOM."),
    c("React Fundamentals", "Full Stack", "Intermediate", "Video", 8, 28, "Components, props, state and hooks by building small apps."),
    c("Node.js and REST APIs", "Full Stack", "Intermediate", "Interactive", 9, 30, "Build and secure an Express API with validation."),
    c("SQL and Database Design", "Full Stack", "Intermediate", "Interactive", 7, 21, "Queries, joins, normalization and indexes."),
    c("Python for Data Analysis", "AI and ML", "Beginner", "Interactive", 7, 22, "NumPy and Pandas on real datasets."),
    c("Intro to Machine Learning", "AI and ML", "Intermediate", "Video", 10, 26, "Train, evaluate and improve your first models."),
    c("Linux for Security", "Cybersecurity", "Beginner", "Interactive", 5, 18, "The command line, permissions and processes."),
    c("Networking Fundamentals", "Cybersecurity", "Beginner", "Text", 6, 20, "IP, DNS, HTTP and how traffic moves."),
    c("Web Security Basics", "Cybersecurity", "Intermediate", "Text", 8, 24, "The most common web vulnerabilities and how to prevent them."),
  ] as never);
  console.log("Added 9 courses");
} else console.log("Courses already exist, skipped");

if ((await db.events.countDocuments({ tenantId: tenant._id })) === 0) {
  const inDays = (d: number, hour: number) => { const t = new Date(); t.setUTCDate(t.getUTCDate() + d); t.setUTCHours(hour, 0, 0, 0); return t; };
  await db.events.insertMany([
    { tenantId: tenant._id, title: "Git and GitHub for teams", kind: "Workshop", startsAt: inDays(3, 6), place: "Computer lab 2", description: "Branches, pull requests and code review with a real repo.", capacity: 40, createdAt: now, updatedAt: now },
    { tenantId: tenant._id, title: "React study session", kind: "Study session", startsAt: inDays(8, 13), place: "Library room B", description: "Bring your questions. We build one small app together.", capacity: null, createdAt: now, updatedAt: now },
    { tenantId: tenant._id, title: "Club hackathon: build for campus", kind: "Hackathon", startsAt: inDays(22, 5), place: "Main hall", description: "Teams of three or four. Build something useful for campus.", capacity: 60, createdAt: now, updatedAt: now },
  ] as never);
  console.log("Added 3 events");
} else console.log("Events already exist, skipped");

await db.client.close();
