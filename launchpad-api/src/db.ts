import { MongoClient, ObjectId, type Collection, type Db } from "mongodb";
import type { Prefs } from "./lib/prefs.js";

export type Role = "admin" | "mentor" | "student";

export type Tenant = { _id: ObjectId; slug: string; name: string; allowSignup?: boolean; createdAt: Date };

export type User = {
  _id: ObjectId;
  tenantId: ObjectId;
  email: string;
  name: string;
  role: Role;
  status: "active" | "disabled";
  passwordHash: string;
  failedLogins: number;
  lockedUntil: Date | null;
  prefs?: Prefs;
  // Missing means an older account, treated as verified.
  emailVerified?: boolean;
  notificationsSeenAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type AuthToken = {
  _id: ObjectId;
  tenantId: ObjectId;
  userId: ObjectId;
  kind: "reset" | "verify";
  tokenHash: string;
  createdAt: Date;
  expiresAt: Date;
};

export type Session = {
  _id: ObjectId;
  tokenHash: string;
  userId: ObjectId;
  tenantId: ObjectId;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  userAgent: string;
};

export type Course = {
  _id: ObjectId;
  tenantId: ObjectId;
  title: string;
  summary: string;
  track: "Full Stack" | "AI and ML" | "Cybersecurity";
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  format: "Video" | "Text" | "Interactive";
  /** Skills printed on the certificate. */
  skills: string[];
  /** Kept in step with the lessons: the count, and the total minutes as hours. */
  hours: number;
  lessons: number;
  author: string;
  status: "draft" | "published";
  createdAt: Date;
  updatedAt: Date;
};

export type Lesson = {
  _id: ObjectId;
  tenantId: ObjectId;
  courseId: ObjectId;
  title: string;
  body: string;
  minutes: number;
  order: number;
  createdAt: Date;
  updatedAt: Date;
};

export const STAGES = ["Beginner", "Intermediate", "Advanced", "Professional"] as const;
export type RoadmapNode = {
  id: string;
  name: string;
  stage: (typeof STAGES)[number];
  difficulty: "Easy" | "Medium" | "Hard";
  time: string;
  overview: string;
  objectives: string[];
  courseId: ObjectId | null;
};
export type Roadmap = {
  _id: ObjectId;
  tenantId: ObjectId;
  title: string;
  track: "Full Stack" | "AI and ML" | "Cybersecurity";
  summary: string;
  status: "draft" | "published";
  nodes: RoadmapNode[];
  createdAt: Date;
  updatedAt: Date;
};

export type Announcement = {
  _id: ObjectId;
  tenantId: ObjectId;
  title: string;
  body: string;
  pinned: boolean;
  authorId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export type Certificate = {
  _id: ObjectId;
  tenantId: ObjectId;
  userId: ObjectId;
  courseId: ObjectId;
  title: string;
  skills: string[];
  hours: number;
  credential: string;
  issuedAt: Date;
};

export type ProjectProgress = {
  _id: ObjectId;
  tenantId: ObjectId;
  userId: ObjectId;
  projectKey: string;
  milestones: string[];
  tasks: { id: string; text: string; done: boolean }[] | null;
  updatedAt: Date;
};

export type ClubEvent = {
  _id: ObjectId;
  tenantId: ObjectId;
  title: string;
  kind: "Workshop" | "Hackathon" | "Study session";
  startsAt: Date;
  place: string;
  description: string;
  capacity: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Rsvp = { _id: ObjectId; tenantId: ObjectId; eventId: ObjectId; userId: ObjectId; createdAt: Date };

export type SubmissionStatus = "submitted" | "approved" | "changes_requested";
export type Submission = {
  _id: ObjectId;
  tenantId: ObjectId;
  userId: ObjectId;
  projectKey: string;
  projectTitle: string;
  repoUrl: string;
  liveUrl: string;
  notes: string;
  status: SubmissionStatus;
  feedback: string;
  reviewedBy: ObjectId | null;
  reviewedAt: Date | null;
  submittedAt: Date;
  updatedAt: Date;
};

export type Enrollment = {
  _id: ObjectId;
  tenantId: ObjectId;
  userId: ObjectId;
  courseId: ObjectId;
  completed: ObjectId[];
  /** Lessons that already counted toward activity, so undo and redo cannot farm a streak. */
  credited: ObjectId[];
  enrolledAt: Date;
  lastActivityAt: Date;
  completedAt: Date | null;
  /** Set when the member leaves. Progress is kept and comes back when they join again. */
  leftAt?: Date | null;
};

/** One row per member per day (East Africa Time) with the work done that day. */
export type Activity = {
  _id: ObjectId;
  tenantId: ObjectId;
  userId: ObjectId;
  day: string;
  lessons: number;
  minutes: number;
};

export type Database = {
  client: MongoClient;
  db: Db;
  tenants: Collection<Tenant>;
  users: Collection<User>;
  authTokens: Collection<AuthToken>;
  sessions: Collection<Session>;
  courses: Collection<Course>;
  events: Collection<ClubEvent>;
  rsvps: Collection<Rsvp>;
  submissions: Collection<Submission>;
  enrollments: Collection<Enrollment>;
  activity: Collection<Activity>;
  lessons: Collection<Lesson>;
  roadmaps: Collection<Roadmap>;
  announcements: Collection<Announcement>;
  certificates: Collection<Certificate>;
  projectProgress: Collection<ProjectProgress>;
};

export async function connect(uri: string, dbName: string): Promise<Database> {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  const database: Database = {
    client,
    db,
    tenants: db.collection<Tenant>("tenants"),
    users: db.collection<User>("users"),
    authTokens: db.collection<AuthToken>("authTokens"),
    sessions: db.collection<Session>("sessions"),
    courses: db.collection<Course>("courses"),
    events: db.collection<ClubEvent>("events"),
    rsvps: db.collection<Rsvp>("rsvps"),
    submissions: db.collection<Submission>("submissions"),
    enrollments: db.collection<Enrollment>("enrollments"),
    activity: db.collection<Activity>("activity"),
    lessons: db.collection<Lesson>("lessons"),
    roadmaps: db.collection<Roadmap>("roadmaps"),
    announcements: db.collection<Announcement>("announcements"),
    certificates: db.collection<Certificate>("certificates"),
    projectProgress: db.collection<ProjectProgress>("projectProgress"),
  };
  await ensureIndexes(database);
  return database;
}

export async function ensureIndexes(d: Database) {
  await d.tenants.createIndex({ slug: 1 }, { unique: true });
  // Email is unique inside a tenant, not across tenants.
  await d.users.createIndex({ tenantId: 1, email: 1 }, { unique: true });
  await d.users.createIndex({ tenantId: 1, role: 1, createdAt: -1 });
  await d.authTokens.createIndex({ tokenHash: 1 }, { unique: true });
  await d.authTokens.createIndex({ userId: 1, kind: 1 });
  await d.authTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await d.sessions.createIndex({ tokenHash: 1 }, { unique: true });
  await d.sessions.createIndex({ userId: 1 });
  await d.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await d.courses.createIndex({ tenantId: 1, status: 1, createdAt: -1 });
  await d.events.createIndex({ tenantId: 1, startsAt: 1 });
  await d.rsvps.createIndex({ tenantId: 1, eventId: 1, userId: 1 }, { unique: true });
  await d.submissions.createIndex({ tenantId: 1, userId: 1, projectKey: 1 }, { unique: true });
  await d.submissions.createIndex({ tenantId: 1, status: 1, submittedAt: -1 });
  await d.enrollments.createIndex({ tenantId: 1, userId: 1, courseId: 1 }, { unique: true });
  await d.enrollments.createIndex({ tenantId: 1, courseId: 1 });
  await d.activity.createIndex({ tenantId: 1, userId: 1, day: 1 }, { unique: true });
  await d.lessons.createIndex({ tenantId: 1, courseId: 1, order: 1 });
  await d.roadmaps.createIndex({ tenantId: 1, status: 1, createdAt: -1 });
  await d.announcements.createIndex({ tenantId: 1, pinned: -1, createdAt: -1 });
  await d.certificates.createIndex({ tenantId: 1, userId: 1, courseId: 1 }, { unique: true });
  await d.certificates.createIndex({ tenantId: 1, credential: 1 }, { unique: true });
  await d.projectProgress.createIndex({ tenantId: 1, userId: 1, projectKey: 1 }, { unique: true });
}

export const toObjectId = (id: unknown): ObjectId | null =>
  typeof id === "string" && ObjectId.isValid(id) && String(new ObjectId(id)) === id ? new ObjectId(id) : null;
