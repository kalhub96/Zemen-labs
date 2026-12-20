import { Router } from "express";
import type { ObjectId } from "mongodb";
import type { Announcement } from "../db.js";
import { z } from "zod";
import { toObjectId, type Database } from "../db.js";
import { announcementCreate, announcementPatch, publicAnnouncement } from "../lib/content.js";
import { notFound } from "../lib/errors.js";
import { parse } from "../lib/validate.js";
import { requireAuth, requireRole } from "../middleware/session.js";

export function announcementsRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  async function present(tenantId: ObjectId, rows: Announcement[]) {
    const users = await db.users.find({ tenantId, _id: { $in: rows.map((a) => a.authorId) } }).toArray();
    const names = new Map(users.map((u) => [String(u._id), u.name]));
    return rows.map((a) => publicAnnouncement(a, names.get(String(a.authorId)) ?? "Club team"));
  }

  r.get("/", async (req, res) => {
    const q = parse(z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(10) }), req.query);
    const tenantId = req.auth!.user.tenantId;
    const [rows, total] = await Promise.all([
      db.announcements.find({ tenantId }).sort({ pinned: -1, createdAt: -1, _id: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).toArray(),
      db.announcements.countDocuments({ tenantId }),
    ]);
    res.json({ items: await present(tenantId, rows), page: q.page, limit: q.limit, total });
  });

  r.post("/", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const body = parse(announcementCreate, req.body);
    const now = new Date();
    const doc = { ...body, tenantId: me.tenantId, authorId: me._id, createdAt: now, updatedAt: now };
    const { insertedId } = await db.announcements.insertOne(doc as never);
    res.status(201).json(publicAnnouncement({ ...doc, _id: insertedId }, me.name));
  });

  r.patch("/:id", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const body = parse(announcementPatch, req.body);
    const doc = await db.announcements.findOneAndUpdate({ _id: id, tenantId: me.tenantId }, { $set: { ...body, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!doc) throw notFound();
    res.json((await present(me.tenantId, [doc]))[0]);
  });

  r.delete("/:id", requireRole("admin"), async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const { deletedCount } = await db.announcements.deleteOne({ _id: id, tenantId: req.auth!.user.tenantId });
    if (!deletedCount) throw notFound();
    res.status(204).end();
  });

  return r;
}
