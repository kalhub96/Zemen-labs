import type { Database, User } from "../db.js";
import type { Config } from "../config.js";
import type { Mailer } from "./mailer.js";
import { hashToken, newToken } from "./token.js";

const TTL = { reset: 60 * 60_000, verify: 24 * 60 * 60_000 } as const;

/** Creates a single use link token. Older tokens of the same kind for this user stop working. */
export async function issueToken(db: Database, user: User, kind: "reset" | "verify") {
  const token = newToken();
  const now = new Date();
  await db.authTokens.deleteMany({ userId: user._id, kind });
  await db.authTokens.insertOne({ tenantId: user.tenantId, userId: user._id, kind, tokenHash: hashToken(token), createdAt: now, expiresAt: new Date(now.getTime() + TTL[kind]) } as never);
  return token;
}

/** Atomically uses a token. Returns the user id, or null when it is wrong, used or expired. */
export async function consumeToken(db: Database, token: string, kind: "reset" | "verify") {
  const doc = await db.authTokens.findOneAndDelete({ tokenHash: hashToken(token), kind, expiresAt: { $gt: new Date() } });
  return doc ? { userId: doc.userId, tenantId: doc.tenantId } : null;
}

const link = (cfg: Config, path: string, token: string, tenant: string) => `${cfg.WEB_ORIGIN}${path}?token=${encodeURIComponent(token)}&tenant=${encodeURIComponent(tenant)}`;

export async function sendVerification(db: Database, cfg: Config, mailer: Mailer, user: User, tenantSlug: string) {
  const token = await issueToken(db, user, "verify");
  await mailer.send({
    to: user.email,
    subject: "Verify your Zemen Labs email",
    text: `Hi ${user.name},\n\nConfirm your email address with this link. It works for 24 hours.\n\n${link(cfg, "/verify-email", token, tenantSlug)}\n\nIf you did not create an account, ignore this email.`,
  });
}

export async function sendReset(db: Database, cfg: Config, mailer: Mailer, user: User, tenantSlug: string) {
  const token = await issueToken(db, user, "reset");
  await mailer.send({
    to: user.email,
    subject: "Reset your Zemen Labs password",
    text: `Hi ${user.name},\n\nChoose a new password with this link. It works for 1 hour and only once.\n\n${link(cfg, "/reset-password", token, tenantSlug)}\n\nIf you did not ask for this, ignore this email. Your password stays the same.`,
  });
}
