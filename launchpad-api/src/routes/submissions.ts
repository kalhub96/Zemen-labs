import { Router } from "express";
import { z } from "zod";
import { toObjectId, type Database } from "../db.js";
import { AppError, notFound } from "../lib/errors.js";
import { parse } from "../lib/validate.js";
import { publicSubmission, PROJECTS, submissionCreate, submissionReview } from "../lib/submissions.js";
import { requireAuth, requireRole } from "../middleware/session.js";

export function submissionsRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  // A member's own submissions.
  r.get("/mine", async (req, res) => {
    const me = req.auth!.user;
    const items = await db.submissions.find({ tenantId: me.tenantId, userId: me._id }).sort({ submittedAt: -1 }).toArray();
    res.json({ items: items.map((s) => publicSubmission(s)) });
  });

  // Submit or resubmit. One submission per member per project. Approved work is locked.
  r.post("/", async (req, res) => {
    const me = req.auth!.user;
    const body = parse(submissionCreate, req.body);
    const now = new Date();
    const key = { tenantId: me.tenantId, userId: me._id, projectKey: body.projectKey };
    const existing = await db.submissions.findOne(key);
    if (existing?.status === "approved") throw new AppError(409, "This project is already approved");
    const set = {
      projectTitle: PROJECTS[body.projectKey],
      repoUrl: body.repoUrl,
      liveUrl: body.liveUrl,
      notes: body.notes,
      status: "submitted" as const,
      feedback: "",
      reviewedBy: null,
      reviewedAt: null,
      submittedAt: now,
      updatedAt: now,
    };
    const doc = await db.submissions.findOneAndUpdate(key, { $set: set, $setOnInsert: key }, { upsert: true, returnDocument: "after" });
    res.status(existing ? 200 : 201).json(publicSubmission(doc!));
  });

  // Admin review queue.
  r.get("/", requireRole("admin"), async (req, res) => {
    const q = parse(
      z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        status: z.enum(["submitted", "approved", "changes_requested", "all"]).default("submitted"),
      }),
      req.query,
    );
    const tenantId = req.auth!.user.tenantId;
    const filter: Record<string, unknown> = { tenantId };
    if (q.status !== "all") filter.status = q.status;
    const [rows, total] = await Promise.all([
      db.submissions.find(filter).sort({ submittedAt: -1, _id: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).toArray(),
      db.submissions.countDocuments(filter),
    ]);
    const users = await db.users.find({ tenantId, _id: { $in: rows.map((s) => s.userId) } }).toArray();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    const items = rows.map((s) => publicSubmission(s, byId.get(String(s.userId))?.name ?? "Removed member", byId.get(String(s.userId))?.email));
    res.json({ items, page: q.page, limit: q.limit, total });
  });

  r.patch("/:id", requireRole("admin"), async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const me = req.auth!.user;
    const body = parse(submissionReview, req.body);
    const now = new Date();
    const doc = await db.submissions.findOneAndUpdate(
      { _id: id, tenantId: me.tenantId },
      { $set: { status: body.status, feedback: body.feedback, reviewedBy: me._id, reviewedAt: now, updatedAt: now } },
      { returnDocument: "after" },
    );
    if (!doc) throw notFound();
    res.json(publicSubmission(doc));
  });

  return r;
}
