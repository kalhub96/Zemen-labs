export const TRACKS = ["Full Stack", "AI and ML", "Cybersecurity"] as const;
export const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
export const FORMATS = ["Video", "Text", "Interactive"] as const;
export const STAGES = ["Beginner", "Intermediate", "Advanced", "Professional"] as const;
export const LEVELS = ["Easy", "Medium", "Hard"] as const;
export const KINDS = ["Workshop", "Hackathon", "Study session"] as const;

export type CourseItem = {
  id: string;
  title: string;
  summary: string;
  track: (typeof TRACKS)[number];
  difficulty: (typeof DIFFICULTIES)[number];
  format: (typeof FORMATS)[number];
  skills: string[];
  hours: number;
  lessons: number;
  author: string;
  status: "draft" | "published";
};

export type EventItem = {
  id: string;
  title: string;
  kind: (typeof KINDS)[number];
  startsAt: string;
  place: string;
  description: string;
  capacity: number | null;
  going: number;
  mine: boolean;
  full: boolean;
};

export type Page<T> = { items: T[]; page: number; limit: number; total: number };

const when = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-US", opts);
export const eventDay = (iso: string) => when(iso, { weekday: "short", month: "short", day: "numeric" });
export const eventTime = (iso: string) => when(iso, { hour: "numeric", minute: "2-digit" });
export const eventFull = (iso: string) => when(iso, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Value for an <input type="datetime-local"> in the viewer's own time zone. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export type SubmissionStatus = "submitted" | "approved" | "changes_requested";
export const SUBMISSION_LABEL: Record<SubmissionStatus, string> = { submitted: "Waiting for review", approved: "Approved", changes_requested: "Changes requested" };

export type SubmissionItem = {
  id: string;
  projectKey: string;
  projectTitle: string;
  repoUrl: string;
  liveUrl: string;
  notes: string;
  status: SubmissionStatus;
  feedback: string;
  submittedAt: string;
  reviewedAt: string | null;
  member?: { name: string; email: string };
};

export type EnrollmentItem = {
  courseId: string;
  course: CourseItem;
  completed: string[];
  progress: number;
  enrolledAt: string;
  lastActivityAt: string;
  completedAt: string | null;
  nextLesson: { id: string; title: string; position: number } | null;
};

export type EnrollmentDetail = EnrollmentItem & { lessons: { id: string; title: string; minutes: number; order: number; done: boolean }[] };
export type LessonView = LessonItem & { position: number; total: number; prevId: string | null; nextId: string | null; course: { id: string; title: string } };

export type Stats = {
  streak: number;
  bestStreak: number;
  certificates: number;
  tracks: string[];
  days: { date: string; count: number }[];
  hours: number;
  lessonsCompleted: number;
  coursesCompleted: number;
  active: number;
  projectsApproved: number;
  week: { day: string; label: string; hours: number }[];
};

export type LessonItem = { id: string; title: string; minutes: number; order: number; body?: string };

export type NodeState = "locked" | "available" | "in-progress" | "completed" | "soon";
export type RoadmapNodeItem = {
  id: string;
  name: string;
  stage: (typeof STAGES)[number];
  difficulty: (typeof LEVELS)[number];
  time: string;
  overview: string;
  objectives: string[];
  courseId: string | null;
  course: { id: string; title: string; status: "draft" | "published"; lessons: number } | null;
  state: NodeState;
  progress: number;
};
export type RoadmapSummary = {
  id: string;
  title: string;
  track: (typeof TRACKS)[number];
  summary: string;
  status: "draft" | "published";
  topics: number;
  done: number;
  progress: number;
  stagesCompleted: number;
  nodeCount: number;
  next: { name: string; courseId: string | null } | null;
};
export type RoadmapDetail = Omit<RoadmapSummary, "stagesCompleted" | "nodeCount" | "next"> & {
  stages: { name: (typeof STAGES)[number]; total: number; done: number }[];
  nodes: RoadmapNodeItem[];
};

export type AnnouncementItem = { id: string; title: string; body: string; pinned: boolean; author: string; createdAt: string };
export type CertificateItem = { id: string; title: string; skills: string[]; hours: number; credential: string; issuedAt: string; courseId: string };
