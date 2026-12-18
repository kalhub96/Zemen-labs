import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Config } from "../config.js";
import type { Database, User } from "../db.js";
import { AppError } from "../lib/errors.js";
import { dummyHash, hashPassword, needsRehash, verifyPassword } from "../lib/password.js";
import { email, password, slug } from "../lib/schemas.js";
import { parse } from "../lib/validate.js";
import { requireAuth, sessionService } from "../middleware/session.js";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;

export const publicUser = (u: User) => ({
  id: String(u._id),
  email: u.email,
  name: u.name,
  role: u.role,
  status: u.status,
  createdAt: u.createdAt,
});

export function authRouter(db: Database, cfg: Config, sessions: ReturnType<typeof sessionService>) {
  const r = Router();
  const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });
  const invalid = () => new AppError(401, "Wrong email or password");

  r.post("/login", loginLimit, async (req, res) => {
    const body = parse(z.object({ tenant: slug, email, password: z.string().min(1).max(128) }), req.body);
    const tenant = await db.tenants.findOne({ slug: body.tenant });
    const user = tenant ? await db.users.findOne({ tenantId: tenant._id, email: body.email }) : null;

    // Always run one full PBKDF2 so timing does not reveal which emails exist.
    const stored = user?.passwordHash ?? (await dummyHash(cfg.PASSWORD_PEPPER));
    const ok = await verifyPassword(body.password, stored, cfg.PASSWORD_PEPPER);
    if (!user) throw invalid();

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) throw invalid();
    if (!ok) {
      const fails = user.failedLogins + 1;
      await db.users.updateOne(
        { _id: user._id, tenantId: user.tenantId },
        { $set: { failedLogins: fails >= MAX_FAILS ? 0 : fails, lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MS) : null } },
      );
      throw invalid();
    }
    if (user.status !== "active") throw invalid();

    const update: Partial<User> = { failedLogins: 0, lockedUntil: null };
    if (needsRehash(user.passwordHash)) update.passwordHash = await hashPassword(body.password, cfg.PASSWORD_PEPPER);
    await db.users.updateOne({ _id: user._id, tenantId: user.tenantId }, { $set: update });

    await sessions.create(user, req, res);
    res.json({ user: publicUser(user), tenant: { slug: tenant!.slug, name: tenant!.name } });
  });

  r.post("/logout", async (req, res) => {
    await sessions.destroy(req, res);
    res.status(204).end();
  });

  r.get("/me", requireAuth, async (req, res) => {
    const { user } = req.auth!;
    const tenant = await db.tenants.findOne({ _id: user.tenantId });
    res.json({ user: publicUser(user), tenant: tenant && { slug: tenant.slug, name: tenant.name } });
  });

  r.post("/password", requireAuth, async (req, res) => {
    const body = parse(z.object({ current: z.string().min(1).max(128), next: password }), req.body);
    const { user, session } = req.auth!;
    if (!(await verifyPassword(body.current, user.passwordHash, cfg.PASSWORD_PEPPER))) throw new AppError(400, "Current password is wrong");
    const passwordHash = await hashPassword(body.next, cfg.PASSWORD_PEPPER);
    await db.users.updateOne({ _id: user._id, tenantId: user.tenantId }, { $set: { passwordHash, updatedAt: new Date() } });
    // Sign out every other device.
    await db.sessions.deleteMany({ userId: user._id, _id: { $ne: session._id } });
    res.status(204).end();
  });

  return r;
}
