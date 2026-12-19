import { z } from "zod";
import type { Submission } from "../db.js";

// Projects members can submit. Add a line here when a new project goes live.
export const PROJECTS = { "task-manager": "Task Management Application" } as const;
export type ProjectKey = keyof typeof PROJECTS;

const github = z
  .string()
  .trim()
  .regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/, "Enter a GitHub repository link like https://github.com/you/task-manager");
const web = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/[^\s.]+\.[^\s]+$/.test(v), "Enter a full web address that starts with https://");

export const submissionCreate = z
  .object({
    projectKey: z.enum(Object.keys(PROJECTS) as [ProjectKey, ...ProjectKey[]]),
    repoUrl: github,
    liveUrl: web.default(""),
    notes: z.string().trim().max(1000).default(""),
  })
  .strict();

export const submissionReview = z
  .object({
    status: z.enum(["approved", "changes_requested"]),
    feedback: z.string().trim().max(1000).default(""),
  })
  .strict()
  .refine((b) => b.status !== "changes_requested" || b.feedback.length >= 3, { message: "Tell the member what to change", path: ["feedback"] });

export const publicSubmission = (s: Submission, userName?: string, userEmail?: string) => ({
  id: String(s._id),
  projectKey: s.projectKey,
  projectTitle: s.projectTitle,
  repoUrl: s.repoUrl,
  liveUrl: s.liveUrl,
  notes: s.notes,
  status: s.status,
  feedback: s.feedback,
  submittedAt: s.submittedAt,
  reviewedAt: s.reviewedAt,
  ...(userName !== undefined ? { member: { name: userName, email: userEmail ?? "" } } : {}),
});
