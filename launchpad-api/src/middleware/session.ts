import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { Config } from "../config.js";
import type { Database, Role, Session, User } from "../db.js";
import { forbidden, unauthorized } from "../lib/errors.js";
import { hashToken, newToken } from "../lib/token.js";

declare module "express-serve-static-core" {
  interface Request {
    auth?: { user: User; session: Session };
  }
}

const TOUCH_EVERY_MS = 60_000;

export function sessionService(db: Database, cfg: Config) {
  const idleMs = cfg.SESSION_IDLE_MINUTES * 60_000;
  const absoluteMs = cfg.SESSION_ABSOLUTE_DAYS * 86_400_000;

  const cookieOptions = (maxAge: number) =>
    ({ httpOnly: true, secure: cfg.cookieSecure, sameSite: "lax", path: "/", maxAge }) as const;

  async function create(user: User, req: Request, res: Response) {
    const token = newToken();
    const now = new Date();
    await db.sessions.insertOne({
      tokenHash: hashToken(token),
      userId: user._id,
      tenantId: user.tenantId,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + absoluteMs),
      userAgent: (req.get("user-agent") ?? "").slice(0, 200),
    } as Session);
    res.cookie(cfg.cookieName, token, cookieOptions(absoluteMs));
  }

  async function destroy(req: Request, res: Response) {
    const token = req.cookies?.[cfg.cookieName];
    if (typeof token === "string") await db.sessions.deleteOne({ tokenHash: hashToken(token) });
    res.clearCookie(cfg.cookieName, cookieOptions(0));
  }

  /** Reads the cookie, validates the session and loads the user. Sets req.auth. */
  const load: RequestHandler = async (req, res, next) => {
    const token = req.cookies?.[cfg.cookieName];
    if (typeof token !== "string") return next();
    const session = await db.sessions.findOne({ tokenHash: hashToken(token) });
    const now = Date.now();
    if (!session || session.expiresAt.getTime() <= now || now - session.lastSeenAt.getTime() > idleMs) {
      if (session) await db.sessions.deleteOne({ _id: session._id });
      res.clearCookie(cfg.cookieName, cookieOptions(0));
      return next();
    }
    // The tenant comes from the session, never from the request.
    const user = await db.users.findOne({ _id: session.userId, tenantId: session.tenantId });
    if (!user || user.status !== "active") {
      await db.sessions.deleteOne({ _id: session._id });
      res.clearCookie(cfg.cookieName, cookieOptions(0));
      return next();
    }
    if (now - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
      await db.sessions.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date(now) } });
    }
    req.auth = { user, session };
    next();
  };

  return { create, destroy, load };
}

export const requireAuth: RequestHandler = (req, _res, next) => (req.auth ? next() : next(unauthorized()));

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(unauthorized());
    return roles.includes(req.auth.user.role) ? next() : next(forbidden());
  };
