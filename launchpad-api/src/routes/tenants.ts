import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import type { Config } from "../config.js";
import type { Database } from "../db.js";
import { AppError } from "../lib/errors.js";
import { hashPassword } from "../lib/password.js";
import { email, password, slug } from "../lib/schemas.js";
import { parse } from "../lib/validate.js";
import { publicUser } from "./auth.js";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Creates a tenant and its first admin. Protected by the bootstrap token, not by a session. */
export function tenantsRouter(db: Database, cfg: Config) {
  const r = Router();
  r.post("/", async (req, res) => {
    const token = req.get("x-bootstrap-token") ?? "";
    if (!same(token, cfg.BOOTSTRAP_TOKEN)) throw new AppError(403, "Forbidden");
    const body = parse(
      z.object({ slug, name: z.string().trim().min(2).max(80), admin: z.object({ email, name: z.string().trim().min(2).max(80), password }) }),
      req.body,
    );
    const now = new Date();
    const tenant = { slug: body.slug, name: body.name, allowSignup: true, createdAt: now };
    let tenantId;
    try {
      tenantId = (await db.tenants.insertOne(tenant as never)).insertedId;
    } catch (e) {
      if ((e as { code?: number }).code === 11000) throw new AppError(409, "That tenant slug is taken");
      throw e;
    }
    const doc = {
      tenantId,
      email: body.admin.email,
      name: body.admin.name,
      role: "admin" as const,
      status: "active" as const,
      passwordHash: await hashPassword(body.admin.password, cfg.PASSWORD_PEPPER),
      failedLogins: 0,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now,
    };
    const { insertedId } = await db.users.insertOne(doc as never);
    res.status(201).json({ tenant: { id: String(tenantId), slug: body.slug, name: body.name }, admin: publicUser({ ...doc, _id: insertedId }) });
  });
  return r;
}
