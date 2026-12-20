import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Config } from "../config.js";
import type { Database, User } from "../db.js";
import { consumeToken, sendReset, sendVerification } from "../lib/auth-tokens.js";
import { AppError } from "../lib/errors.js";
import type { Mailer } from "../lib/mailer.js";
import { dummyHash, hashPassword, needsRehash, verifyPassword } from "../lib/password.js";
import { DEFAULT_PREFS, prefsSchema } from "../lib/prefs.js";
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
  emailVerified: u.emailVerified !== false,
  prefs: u.prefs ?? DEFAULT_PREFS,
  createdAt: u.createdAt,
});

export function authRouter(db: Database, cfg: Config, sessions: ReturnType<typeof sessionService>, mailer: Mailer) {
  const r = Router();
  const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });
  const registerLimit = rateLimit({ windowMs: 60 * 60_000, limit: 20, standardHeaders: true, legacyHeaders: false });
  const mailLimit = rateLimit({ windowMs: 60 * 60_000, limit: cfg.NODE_ENV === "test" ? 1000 : 10, standardHeaders: true, legacyHeaders: false });
  const invalid = () => new AppError(401, "Wrong email or password");

  // Self signup always creates a student. Admins and mentors are created by an admin.
  r.post("/register", registerLimit, async (req, res) => {
    const body = parse(z.object({ tenant: slug, name: z.string().trim().min(2).max(80), email, password }), req.body);
    const tenant = await db.tenants.findOne({ slug: body.tenant });
    if (!tenant || tenant.allowSignup === false) throw new AppError(403, "Sign up is closed for this club");
    const now = new Date();
    const doc = {
      tenantId: tenant._id,
      email: body.email,
      name: body.name,
      role: "student" as const,
      status: "active" as const,
      passwordHash: await hashPassword(body.password, cfg.PASSWORD_PEPPER),
      emailVerified: false,
      failedLogins: 0,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now,
    };
    let user: User;
    try {
      const { insertedId } = await db.users.insertOne(doc as never);
      user = { ...doc, _id: insertedId };
    } catch (e) {
      if ((e as { code?: number }).code === 11000) throw new AppError(409, "That email already has an account");
      throw e;
    }
    // A broken mail server must not block signup. The member can resend from the banner.
    sendVerification(db, cfg, mailer, user, tenant.slug).catch((e) => console.error("verification email failed", e));
    await sessions.create(user, req, res);
    res.status(201).json({ user: publicUser(user), tenant: { slug: tenant.slug, name: tenant.name } });
  });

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

  // Own profile only. Strict, so role, status or email cannot be changed here.
  r.patch("/me", requireAuth, async (req, res) => {
    const body = parse(
      z
        .object({ name: z.string().trim().min(2).max(80).optional(), prefs: prefsSchema.optional() })
        .strict()
        .refine((b) => Object.keys(b).length > 0, "Nothing to update"),
      req.body,
    );
    const { user } = req.auth!;
    const updated = await db.users.findOneAndUpdate(
      { _id: user._id, tenantId: user.tenantId },
      { $set: { ...body, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!updated) throw new AppError(404, "Not found");
    res.json({ user: publicUser(updated) });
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

  // Always answers 204 so nobody can learn which emails have an account.
  r.post("/forgot", mailLimit, async (req, res) => {
    const body = parse(z.object({ tenant: slug, email }), req.body);
    const tenant = await db.tenants.findOne({ slug: body.tenant });
    const user = tenant ? await db.users.findOne({ tenantId: tenant._id, email: body.email, status: "active" }) : null;
    if (user && tenant) await sendReset(db, cfg, mailer, user, tenant.slug).catch((e) => console.error("reset email failed", e));
    res.status(204).end();
  });

  r.post("/reset", mailLimit, async (req, res) => {
    const body = parse(z.object({ token: z.string().min(20).max(100), next: password }), req.body);
    const used = await consumeToken(db, body.token, "reset");
    if (!used) throw new AppError(400, "This link is invalid or has expired");
    const passwordHash = await hashPassword(body.next, cfg.PASSWORD_PEPPER);
    // Having the emailed link also proves the address, and clears any lockout.
    await db.users.updateOne({ _id: used.userId, tenantId: used.tenantId }, { $set: { passwordHash, failedLogins: 0, lockedUntil: null, emailVerified: true, updatedAt: new Date() } });
    await db.sessions.deleteMany({ userId: used.userId });
    res.status(204).end();
  });

  r.post("/verify", mailLimit, async (req, res) => {
    const body = parse(z.object({ token: z.string().min(20).max(100) }), req.body);
    const used = await consumeToken(db, body.token, "verify");
    if (!used) throw new AppError(400, "This link is invalid or has expired");
    await db.users.updateOne({ _id: used.userId, tenantId: used.tenantId }, { $set: { emailVerified: true, updatedAt: new Date() } });
    res.status(204).end();
  });

  r.post("/verify/resend", requireAuth, mailLimit, async (req, res) => {
    const { user } = req.auth!;
    if (user.emailVerified !== false) return void res.status(204).end();
    const tenant = await db.tenants.findOne({ _id: user.tenantId });
    if (tenant) await sendVerification(db, cfg, mailer, user, tenant.slug);
    res.status(204).end();
  });

  return r;
}
