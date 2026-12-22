import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { toObjectId, type Course, type Database, type Enrollment, type Roadmap, type RoadmapNode } from "../db.js";
import { nodeCreate, nodePatch, moveBody, roadmapCreate, roadmapPatch, TRACKS } from "../lib/content.js";
import { AppError, notFound } from "../lib/errors.js";
import { summarize } from "../lib/roadmap-state.js";
import { parse } from "../lib/validate.js";
import { requireAuth, requireRole } from "../middleware/session.js";

const MAX_NODES = 60;
const head = (r: Roadmap) => ({ id: String(r._id), title: r.title, track: r.track, summary: r.summary, status: r.status });

export function roadmapsRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  async function context(tenantId: Roadmap["tenantId"], userId: Enrollment["userId"], roadmaps: Roadmap[]) {
    const ids = [...new Map(roadmaps.flatMap((m) => m.nodes).filter((n) => n.courseId).map((n) => [String(n.courseId), n.courseId!])).values()];
    const all = ids.length ? await db.courses.find({ tenantId, _id: { $in: ids } }).toArray() : [];
    const enrollments = ids.length ? await db.enrollments.find({ tenantId, userId, courseId: { $in: ids }, $or: [{ leftAt: null }, { completedAt: { $ne: null } }] }).toArray() : [];
    return {
      everyCourse: new Map(all.map((c) => [String(c._id), c])),
      courses: new Map(all.filter((c) => c.status === "published").map((c) => [String(c._id), c])),
      enrollments: new Map(enrollments.map((e) => [String(e.courseId), e])),
    };
  }

  async function load(tenantId: Roadmap["tenantId"], id: unknown, adminView: boolean) {
    const _id = toObjectId(id);
    const doc = _id && (await db.roadmaps.findOne({ _id, tenantId, ...(adminView ? {} : { status: "published" as const }) }));
    if (!doc) throw notFound();
    return doc;
  }

  const courseRef = async (tenantId: Roadmap["tenantId"], id: string | null) => {
    if (id === null) return null;
    const _id = toObjectId(id);
    if (!_id || !(await db.courses.findOne({ _id, tenantId }, { projection: { _id: 1 } }))) {
      throw new AppError(400, "Invalid input", [{ path: "courseId", message: "Choose a course from this club" }]);
    }
    return _id;
  };

  r.get("/", async (req, res) => {
    const me = req.auth!.user;
    const q = parse(z.object({ status: z.enum(["draft", "published", "all"]).optional(), track: z.enum(TRACKS).optional() }), req.query);
    const filter: Record<string, unknown> = { tenantId: me.tenantId };
    if (me.role !== "admin") filter.status = "published";
    else if (q.status && q.status !== "all") filter.status = q.status;
    if (q.track) filter.track = q.track;
    const rows = await db.roadmaps.find(filter).sort({ createdAt: 1, _id: 1 }).toArray();
    const ctx = await context(me.tenantId, me._id, rows);
    res.json({
      items: rows.map((m) => {
        const s = summarize(m, ctx);
        return { ...head(m), topics: s.topics, done: s.done, progress: s.progress, stagesCompleted: s.stagesCompleted, nodeCount: m.nodes.length, next: s.next };
      }),
    });
  });

  const detail = async (m: Roadmap, me: { tenantId: Roadmap["tenantId"]; _id: Enrollment["userId"] }) => {
    const ctx = await context(me.tenantId, me._id, [m]);
    const s = summarize(m, ctx);
    return {
      ...head(m),
      topics: s.topics,
      done: s.done,
      progress: s.progress,
      stages: s.stages,
      nodes: s.rows.map(({ node, state, progress }) => {
        const c: Course | undefined = node.courseId ? ctx.everyCourse.get(String(node.courseId)) : undefined;
        return {
          id: node.id,
          name: node.name,
          stage: node.stage,
          difficulty: node.difficulty,
          time: node.time,
          overview: node.overview,
          objectives: node.objectives,
          courseId: node.courseId ? String(node.courseId) : null,
          course: c ? { id: String(c._id), title: c.title, status: c.status, lessons: c.lessons } : null,
          state,
          progress,
        };
      }),
    };
  };

  r.get("/:id", async (req, res) => {
    const me = req.auth!.user;
    res.json(await detail(await load(me.tenantId, req.params.id, me.role === "admin"), me));
  });

  r.post("/", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const body = parse(roadmapCreate, req.body);
    const now = new Date();
    const doc = { ...body, nodes: [] as RoadmapNode[], tenantId: me.tenantId, createdAt: now, updatedAt: now };
    const { insertedId } = await db.roadmaps.insertOne(doc as never);
    res.status(201).json(await detail({ ...doc, _id: insertedId }, me));
  });

  r.patch("/:id", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const body = parse(roadmapPatch, req.body);
    const doc = await db.roadmaps.findOneAndUpdate({ _id: id, tenantId: me.tenantId }, { $set: { ...body, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!doc) throw notFound();
    res.json(await detail(doc, me));
  });

  r.delete("/:id", requireRole("admin"), async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const { deletedCount } = await db.roadmaps.deleteOne({ _id: id, tenantId: req.auth!.user.tenantId });
    if (!deletedCount) throw notFound();
    res.status(204).end();
  });

  // Topics
  r.post("/:id/nodes", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const m = await load(me.tenantId, req.params.id, true);
    if (m.nodes.length >= MAX_NODES) throw new AppError(400, `A roadmap can have at most ${MAX_NODES} topics`);
    const body = parse(nodeCreate, req.body);
    const node: RoadmapNode = { ...body, id: randomBytes(6).toString("hex"), courseId: await courseRef(me.tenantId, body.courseId) };
    const doc = await db.roadmaps.findOneAndUpdate({ _id: m._id, tenantId: me.tenantId }, { $push: { nodes: node }, $set: { updatedAt: new Date() } }, { returnDocument: "after" });
    res.status(201).json(await detail(doc!, me));
  });

  r.patch("/:id/nodes/:nodeId", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const m = await load(me.tenantId, req.params.id, true);
    const body = parse(nodePatch, req.body);
    const set: Record<string, unknown> = { updatedAt: new Date() };
    for (const [k, v] of Object.entries(body)) set[k === "courseId" ? "nodes.$.courseId" : `nodes.$.${k}`] = k === "courseId" ? await courseRef(me.tenantId, v as string | null) : v;
    const doc = await db.roadmaps.findOneAndUpdate({ _id: m._id, tenantId: me.tenantId, "nodes.id": String(req.params.nodeId) }, { $set: set }, { returnDocument: "after" });
    if (!doc) throw notFound();
    res.json(await detail(doc, me));
  });

  r.delete("/:id/nodes/:nodeId", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const m = await load(me.tenantId, req.params.id, true);
    const doc = await db.roadmaps.findOneAndUpdate({ _id: m._id, tenantId: me.tenantId, "nodes.id": String(req.params.nodeId) }, { $pull: { nodes: { id: String(req.params.nodeId) } }, $set: { updatedAt: new Date() } }, { returnDocument: "after" });
    if (!doc) throw notFound();
    res.json(await detail(doc, me));
  });

  // Swap with the nearest topic of the same stage above or below.
  r.post("/:id/nodes/:nodeId/move", requireRole("admin"), async (req, res) => {
    const me = req.auth!.user;
    const m = await load(me.tenantId, req.params.id, true);
    const { direction } = parse(moveBody, req.body);
    const nodes = [...m.nodes];
    const at = nodes.findIndex((n) => n.id === String(req.params.nodeId));
    if (at < 0) throw notFound();
    const step = direction === "up" ? -1 : 1;
    let j = at + step;
    while (j >= 0 && j < nodes.length && nodes[j]!.stage !== nodes[at]!.stage) j += step;
    if (j >= 0 && j < nodes.length) [nodes[at], nodes[j]] = [nodes[j]!, nodes[at]!];
    const doc = await db.roadmaps.findOneAndUpdate({ _id: m._id, tenantId: me.tenantId }, { $set: { nodes, updatedAt: new Date() } }, { returnDocument: "after" });
    res.json(await detail(doc!, me));
  });

  return r;
}
