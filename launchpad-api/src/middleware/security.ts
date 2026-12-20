import type { RequestHandler } from "express";
import type { Config } from "../config.js";
import { AppError } from "../lib/errors.js";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/** Cookie auth needs CSRF protection: state-changing requests must come from our own web origin. */
export const originCheck =
  (cfg: Config): RequestHandler =>
  (req, _res, next) => {
    if (SAFE.has(req.method)) return next();
    const origin = req.get("origin");
    if (origin !== cfg.WEB_ORIGIN) return next(new AppError(403, "Bad origin"));
    next();
  };

export const cors =
  (cfg: Config): RequestHandler =>
  (req, res, next) => {
    if (req.get("origin") === cfg.WEB_ORIGIN) {
      res.setHeader("Access-Control-Allow-Origin", cfg.WEB_ORIGIN);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Headers", "content-type,x-tenant");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      res.setHeader("Vary", "Origin");
    }
    if (req.method === "OPTIONS") return void res.sendStatus(204);
    next();
  };
