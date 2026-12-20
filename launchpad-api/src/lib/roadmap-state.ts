import type { Course, Enrollment, Roadmap, RoadmapNode } from "../db.js";
import { STAGES } from "../db.js";
import { percent } from "./progress.js";

export type NodeState = "locked" | "available" | "in-progress" | "completed" | "soon";

type Ctx = { courses: Map<string, Course>; enrollments: Map<string, Enrollment> };

/** The state of each topic for one member. A stage opens when every earlier stage with courses is finished. */
export function nodeStates(roadmap: Roadmap, ctx: Ctx) {
  const done = (n: RoadmapNode) => !!n.courseId && !!ctx.enrollments.get(String(n.courseId))?.completedAt;
  const linked = (n: RoadmapNode) => !!n.courseId && ctx.courses.has(String(n.courseId));
  let open = true;
  const unlocked = new Map<string, boolean>();
  for (const stage of STAGES) {
    unlocked.set(stage, open);
    const nodes = roadmap.nodes.filter((n) => n.stage === stage && linked(n));
    if (!nodes.every(done)) open = false;
  }
  return roadmap.nodes.map((n) => {
    const e = n.courseId ? ctx.enrollments.get(String(n.courseId)) : undefined;
    const course = n.courseId ? ctx.courses.get(String(n.courseId)) : undefined;
    let state: NodeState;
    if (!course) state = "soon";
    else if (e?.completedAt) state = "completed";
    else if (e) state = "in-progress";
    else state = unlocked.get(n.stage) ? "available" : "locked";
    return { node: n, course, state, progress: e && course ? percent(e.completed.length, course.lessons) : 0 };
  });
}

export function summarize(roadmap: Roadmap, ctx: Ctx) {
  const rows = nodeStates(roadmap, ctx);
  const stages = STAGES.map((name) => {
    const inStage = rows.filter((r) => r.node.stage === name && r.state !== "soon");
    return { name, total: inStage.length, done: inStage.filter((r) => r.state === "completed").length };
  }).filter((s) => s.total > 0);
  const counted = rows.filter((r) => r.state !== "soon");
  const done = counted.filter((r) => r.state === "completed").length;
  const next = rows.find((r) => r.state === "in-progress") ?? rows.find((r) => r.state === "available");
  return {
    rows,
    stages,
    topics: counted.length,
    done,
    progress: percent(done, counted.length),
    stagesCompleted: stages.filter((s) => s.done === s.total).length,
    next: next ? { name: next.node.name, courseId: next.node.courseId ? String(next.node.courseId) : null } : null,
  };
}
