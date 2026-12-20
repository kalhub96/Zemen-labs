import { Router } from "express";
import { toObjectId, type Certificate, type Database } from "../db.js";
import { notFound } from "../lib/errors.js";
import { requireAuth } from "../middleware/session.js";

const view = (c: Certificate) => ({ id: String(c._id), title: c.title, skills: c.skills, hours: c.hours, credential: c.credential, issuedAt: c.issuedAt, courseId: String(c.courseId) });

export function certificatesRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  r.get("/mine", async (req, res) => {
    const me = req.auth!.user;
    const items = await db.certificates.find({ tenantId: me.tenantId, userId: me._id }).sort({ issuedAt: -1 }).toArray();
    res.json({ items: items.map(view) });
  });

  // A certificate is private to its owner.
  r.get("/:id", async (req, res) => {
    const me = req.auth!.user;
    const id = toObjectId(req.params.id);
    const cert = id && (await db.certificates.findOne({ _id: id, tenantId: me.tenantId, userId: me._id }));
    if (!cert) throw notFound();
    res.json(view(cert));
  });

  return r;
}
