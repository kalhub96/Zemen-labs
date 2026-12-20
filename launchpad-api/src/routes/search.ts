import { Router } from "express";
import { z } from "zod";
import type { Database } from "../db.js";
import { PROJECTS } from "../lib/submissions.js";
import { parse } from "../lib/validate.js";
import { requireAuth } from "../middleware/session.js";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One box that finds courses, roadmaps and projects in the member's own club.
export function searchRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  r.get("/", async (req, res) => {
    const { q } = parse(z.object({ q: z.string().trim().min(2).max(60) }), req.query);
    const me = req.auth!.user;
    const rx = new RegExp(escape(q), "i");
    const [courses, roadmaps] = await Promise.all([
      db.courses.find({ tenantId: me.tenantId, status: "published", $or: [{ title: rx }, { summary: rx }] }).limit(5).toArray(),
      db.roadmaps.find({ tenantId: me.tenantId, status: "published", $or: [{ title: rx }, { "nodes.name": rx }] }).limit(5).toArray(),
    ]);
    res.json({
      courses: courses.map((c) => ({ id: String(c._id), title: c.title, track: c.track })),
      roadmaps: roadmaps.map((m) => ({ id: String(m._id), title: m.title, track: m.track })),
      projects: Object.entries(PROJECTS).filter(([, title]) => rx.test(title)).map(([key, title]) => ({ key, title })),
    });
  });

  return r;
}
