import { Router } from "express";
import { z } from "zod";
import type { Database } from "../db.js";
import { notFound } from "../lib/errors.js";
import { PROJECTS } from "../lib/submissions.js";
import { parse } from "../lib/validate.js";
import { requireAuth } from "../middleware/session.js";

const body = z
  .object({
    milestones: z.array(z.string().min(1).max(40)).max(30),
    tasks: z.array(z.object({ id: z.string().min(1).max(40), text: z.string().trim().min(1).max(160), done: z.boolean() }).strict()).max(60),
  })
  .strict();

// A member's own checklist for a project. Nothing here is visible to other members.
export function projectProgressRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  const keyOf = (v: unknown) => {
    if (typeof v !== "string" || !(v in PROJECTS)) throw notFound();
    return v;
  };

  r.get("/:key", async (req, res) => {
    const me = req.auth!.user;
    const doc = await db.projectProgress.findOne({ tenantId: me.tenantId, userId: me._id, projectKey: keyOf(req.params.key) });
    res.json({ milestones: doc?.milestones ?? [], tasks: doc?.tasks ?? null });
  });

  r.put("/:key", async (req, res) => {
    const me = req.auth!.user;
    const projectKey = keyOf(req.params.key);
    const b = parse(body, req.body);
    const key = { tenantId: me.tenantId, userId: me._id, projectKey };
    await db.projectProgress.updateOne(key, { $set: { milestones: [...new Set(b.milestones)], tasks: b.tasks, updatedAt: new Date() }, $setOnInsert: key }, { upsert: true });
    res.json({ milestones: [...new Set(b.milestones)], tasks: b.tasks });
  });

  return r;
}
