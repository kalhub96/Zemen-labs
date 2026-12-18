import { Router } from "express";
import { z } from "zod";
import type { Config } from "../config.js";
import { toObjectId, type Database } from "../db.js";
import { AppError, notFound } from "../lib/errors.js";
import { hashPassword } from "../lib/password.js";
import { email, password, role } from "../lib/schemas.js";
import { parse } from "../lib/validate.js";
import { requireAuth, requireRole } from "../middleware/session.js";
import { publicUser } from "./auth.js";

const name = z.string().trim().min(2).max(80);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function usersRouter(db: Database, cfg: Config) {
  const r = Router();
  r.use(requireAuth, requireRole("admin"));

  // Every query below includes tenantId from the session. That is the tenant wall.
  r.get("/", async (req, res) => {
    const q = parse(
      z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        role: role.optional(),
        q: z.string().trim().max(80).optional(),
      }),
      req.query,
    );
    const tenantId = req.auth!.user.tenantId;
    const filter: Record<string, unknown> = { tenantId };
    if (q.role) filter.role = q.role;
    if (q.q) {
      const re = new RegExp(escapeRe(q.q), "i");
      filter.$or = [{ name: re }, { email: re }];
    }
    const [items, total] = await Promise.all([
      db.users.find(filter).sort({ createdAt: -1, _id: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).toArray(),
      db.users.countDocuments(filter),
    ]);
    res.json({ items: items.map(publicUser), page: q.page, limit: q.limit, total });
  });

  r.post("/", async (req, res) => {
    const body = parse(z.object({ email, name, role, password }), req.body);
    const now = new Date();
    const doc = {
      tenantId: req.auth!.user.tenantId,
      email: body.email,
      name: body.name,
      role: body.role,
      status: "active" as const,
      passwordHash: await hashPassword(body.password, cfg.PASSWORD_PEPPER),
      failedLogins: 0,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now,
    };
    try {
      const { insertedId } = await db.users.insertOne(doc as never);
      res.status(201).json(publicUser({ ...doc, _id: insertedId }));
    } catch (e) {
      if ((e as { code?: number }).code === 11000) throw new AppError(409, "That email already exists");
      throw e;
    }
  });

  r.get("/:id", async (req, res) => {
    const id = toObjectId(req.params.id);
    const user = id && (await db.users.findOne({ _id: id, tenantId: req.auth!.user.tenantId }));
    if (!user) throw notFound();
    res.json(publicUser(user));
  });

  r.patch("/:id", async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const body = parse(z.object({ name: name.optional(), role: role.optional(), status: z.enum(["active", "disabled"]).optional() }).refine((b) => Object.keys(b).length > 0, "Nothing to update"), req.body);
    const me = req.auth!.user;
    if (id.equals(me._id) && (body.role || body.status)) throw new AppError(400, "You cannot change your own role or status");
    const user = await db.users.findOneAndUpdate({ _id: id, tenantId: me.tenantId }, { $set: { ...body, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!user) throw notFound();
    if (body.status === "disabled") await db.sessions.deleteMany({ userId: id, tenantId: me.tenantId });
    res.json(publicUser(user));
  });

  r.delete("/:id", async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const me = req.auth!.user;
    if (id.equals(me._id)) throw new AppError(400, "You cannot delete yourself");
    const { deletedCount } = await db.users.deleteOne({ _id: id, tenantId: me.tenantId });
    if (!deletedCount) throw notFound();
    await db.sessions.deleteMany({ userId: id, tenantId: me.tenantId });
    res.status(204).end();
  });

  return r;
}
