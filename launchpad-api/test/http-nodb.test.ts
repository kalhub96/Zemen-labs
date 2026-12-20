import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import type { Database } from "../src/db.js";

const cfg = loadConfig({
  NODE_ENV: "test",
  MONGODB_URI: "mongodb://unused",
  PASSWORD_PEPPER: "p".repeat(40),
  BOOTSTRAP_TOKEN: "b".repeat(30),
  WEB_ORIGIN: "http://localhost:3000",
} as NodeJS.ProcessEnv);
// These requests are rejected before any database call, so a stub is enough.
const app = createApp({} as Database, cfg);
const origin = "http://localhost:3000";

describe("requests that never reach the database", () => {
  it("health", async () => {
    expect((await request(app).get("/health")).body).toEqual({ ok: true });
  });
  it("sets security headers", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
  it("rejects state changes from another origin", async () => {
    expect((await request(app).post("/auth/login").set("Origin", "https://evil.example").send({})).status).toBe(403);
    expect((await request(app).post("/auth/login").send({})).status).toBe(403);
  });
  it("validates login input", async () => {
    const res = await request(app).post("/auth/login").set("Origin", origin).send({ tenant: "x", email: "nope", password: "" });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });
  it("validates signup input", async () => {
    const res = await request(app).post("/auth/register").set("Origin", origin).send({ tenant: "smu-cs", name: "A", email: "bad", password: "short" });
    expect(res.status).toBe(400);
    expect([...new Set(res.body.details.map((d: { path: string }) => d.path))].sort()).toEqual(["email", "name", "password"]);
  });
  it("rejects broken JSON", async () => {
    const res = await request(app).post("/auth/login").set("Origin", origin).set("Content-Type", "application/json").send("{oops");
    expect(res.status).toBe(400);
  });
  it("requires a session for protected routes", async () => {
    expect((await request(app).get("/auth/me")).status).toBe(401);
    expect((await request(app).get("/users")).status).toBe(401);
    expect((await request(app).delete("/users/abc").set("Origin", origin)).status).toBe(401);
  });
  it("requires sign in to update the profile", async () => {
    expect((await request(app).patch("/auth/me").set("Origin", origin).send({ name: "Someone" })).status).toBe(401);
  });
  it("requires sign in for submissions", async () => {
    expect((await request(app).get("/submissions")).status).toBe(401);
    expect((await request(app).get("/submissions/mine")).status).toBe(401);
    expect((await request(app).post("/submissions").set("Origin", origin).send({})).status).toBe(401);
    expect((await request(app).patch("/submissions/abc").set("Origin", origin).send({})).status).toBe(401);
  });
  it("requires sign in for enrollments", async () => {
    expect((await request(app).get("/enrollments/mine")).status).toBe(401);
    expect((await request(app).get("/enrollments/stats")).status).toBe(401);
    expect((await request(app).post("/enrollments").set("Origin", origin).send({})).status).toBe(401);
    expect((await request(app).post("/enrollments/abc/lessons/1").set("Origin", origin)).status).toBe(401);
  });
  it("requires sign in for lessons, roadmaps, announcements, certificates and project progress", async () => {
    for (const path of ["/courses/abc/lessons", "/roadmaps", "/roadmaps/abc", "/announcements", "/certificates/mine", "/project-progress/task-manager", "/search?q=abc", "/notifications"]) {
      expect((await request(app).get(path)).status, path).toBe(401);
    }
    expect((await request(app).post("/roadmaps").set("Origin", origin).send({})).status).toBe(401);
    expect((await request(app).put("/project-progress/task-manager").set("Origin", origin).send({})).status).toBe(401);
  });
  it("requires sign in for courses and events", async () => {
    for (const path of ["/courses", "/courses/abc", "/events", "/events/abc"]) {
      expect((await request(app).get(path)).status).toBe(401);
    }
    for (const [method, path] of [["post", "/courses"], ["patch", "/courses/abc"], ["delete", "/courses/abc"], ["post", "/events"], ["patch", "/events/abc"], ["delete", "/events/abc"], ["post", "/events/abc/rsvp"], ["delete", "/events/abc/rsvp"]] as const) {
      expect((await request(app)[method](path).set("Origin", origin).send({})).status).toBe(401);
    }
  });
  it("protects tenant bootstrap", async () => {
    expect((await request(app).post("/tenants").send({})).status).toBe(403);
    expect((await request(app).post("/tenants").set("x-bootstrap-token", "wrong").send({})).status).toBe(403);
  });
  it("returns 404 for unknown routes", async () => {
    expect((await request(app).get("/nope")).status).toBe(404);
  });
  it("rejects malformed reset and verify requests before touching the database", async () => {
    expect((await request(app).post("/auth/reset").set("Origin", origin).send({ token: "short", next: "Passw0rdOne" })).status).toBe(400);
    expect((await request(app).post("/auth/reset").set("Origin", origin).send({ token: "x".repeat(43), next: "weak" })).status).toBe(400);
    expect((await request(app).post("/auth/verify").set("Origin", origin).send({})).status).toBe(400);
    expect((await request(app).post("/auth/forgot").set("Origin", origin).send({ tenant: "smu-cs", email: "nope" })).status).toBe(400);
    expect((await request(app).post("/auth/verify/resend").set("Origin", origin).send({})).status).toBe(401);
  });
});
