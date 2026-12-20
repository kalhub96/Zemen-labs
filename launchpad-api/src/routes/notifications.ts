import { Router } from "express";
import type { Database } from "../db.js";
import { requireAuth } from "../middleware/session.js";

type Item = { id: string; kind: "announcement" | "review" | "certificate"; title: string; body: string; at: Date; href: string };

// Built from real records, so there is nothing to clean up. The member's last read time decides what is new.
export function notificationsRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  r.get("/", async (req, res) => {
    const me = req.auth!.user;
    const since = new Date(Date.now() - 30 * 86400_000);
    const [anns, subs, certs] = await Promise.all([
      db.announcements.find({ tenantId: me.tenantId, createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(10).toArray(),
      db.submissions.find({ tenantId: me.tenantId, userId: me._id, reviewedAt: { $gte: since } }).sort({ reviewedAt: -1 }).limit(10).toArray(),
      db.certificates.find({ tenantId: me.tenantId, userId: me._id, issuedAt: { $gte: since } }).sort({ issuedAt: -1 }).limit(10).toArray(),
    ]);
    const items: Item[] = [
      ...anns.map((a) => ({ id: `a${a._id}`, kind: "announcement" as const, title: a.title, body: a.body, at: a.createdAt, href: "/dashboard" })),
      ...subs.flatMap((s) =>
        s.reviewedAt && (s.status === "approved" || s.status === "changes_requested")
          ? [{ id: `s${s._id}`, kind: "review" as const, title: s.status === "approved" ? "Project approved" : "Changes requested", body: s.projectTitle, at: s.reviewedAt, href: "/projects" }]
          : [],
      ),
      ...certs.map((c) => ({ id: `c${c._id}`, kind: "certificate" as const, title: "Certificate earned", body: c.title, at: c.issuedAt, href: `/certificates/${c._id}` })),
    ]
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, 15);
    const seen = me.notificationsSeenAt?.getTime() ?? 0;
    const out = items.map((i) => ({ ...i, unread: i.at.getTime() > seen }));
    res.json({ items: out, unread: out.filter((i) => i.unread).length });
  });

  r.post("/read", async (req, res) => {
    const me = req.auth!.user;
    await db.users.updateOne({ _id: me._id, tenantId: me.tenantId }, { $set: { notificationsSeenAt: new Date() } });
    res.status(204).end();
  });

  return r;
}
