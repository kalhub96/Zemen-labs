import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import type { Config } from "./config.js";
import type { Database } from "./db.js";
import { AppError } from "./lib/errors.js";
import { createMailer, type Mailer } from "./lib/mailer.js";
import { cors, originCheck } from "./middleware/security.js";
import { sessionService } from "./middleware/session.js";
import { authRouter } from "./routes/auth.js";
import { coursesRouter } from "./routes/courses.js";
import { eventsRouter } from "./routes/events.js";
import { announcementsRouter } from "./routes/announcements.js";
import { certificatesRouter } from "./routes/certificates.js";
import { lessonsRouter } from "./routes/lessons.js";
import { projectProgressRouter } from "./routes/project-progress.js";
import { notificationsRouter } from "./routes/notifications.js";
import { searchRouter } from "./routes/search.js";
import { roadmapsRouter } from "./routes/roadmaps.js";
import { enrollmentsRouter } from "./routes/enrollments.js";
import { submissionsRouter } from "./routes/submissions.js";
import { tenantsRouter } from "./routes/tenants.js";
import { usersRouter } from "./routes/users.js";

export function createApp(db: Database, cfg: Config, mailer: Mailer = createMailer(cfg)) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", cfg.TRUST_PROXY);
  app.use(helmet());
  app.use(cors(cfg));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.get("/health", (_req, res) => void res.json({ ok: true }));

  const sessions = sessionService(db, cfg);
  // Bootstrap is called by an operator with a token, not by a browser.
  app.use("/tenants", tenantsRouter(db, cfg));

  app.use(originCheck(cfg), sessions.load);
  app.use("/auth", authRouter(db, cfg, sessions, mailer));
  app.use("/users", usersRouter(db, cfg));
  app.use("/courses/:courseId/lessons", lessonsRouter(db));
  app.use("/courses", coursesRouter(db));
  app.use("/events", eventsRouter(db));
  app.use("/submissions", submissionsRouter(db));
  app.use("/enrollments", enrollmentsRouter(db));
  app.use("/roadmaps", roadmapsRouter(db));
  app.use("/announcements", announcementsRouter(db));
  app.use("/certificates", certificatesRouter(db));
  app.use("/project-progress", projectProgressRouter(db));
  app.use("/search", searchRouter(db));
  app.use("/notifications", notificationsRouter(db));

  app.use((_req, _res, next) => next(new AppError(404, "Not found")));
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof AppError) return void res.status(err.status).json({ error: err.message, details: err.details });
    if (err?.type === "entity.parse.failed") return void res.status(400).json({ error: "Invalid JSON" });
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  };
  app.use(onError);
  return app;
}
