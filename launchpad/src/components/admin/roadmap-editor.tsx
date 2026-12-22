"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/auth/auth-fields";
import { api } from "@/lib/api";
import { LEVELS, STAGES, type CourseItem, type Page, type RoadmapDetail, type RoadmapNodeItem } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { ConfirmDelete, fieldCls, FormActions, IconButton, readError, SelectField, TextAreaField } from "./admin-ui";
import { SkeletonRows } from "@/components/ui/skeleton";

type Form = { name: string; stage: string; difficulty: string; time: string; courseId: string; overview: string; objectives: string };

function NodeForm({ roadmapId, node, courses, onClose, onSaved }: { roadmapId: string; node: RoadmapNodeItem | null; courses: CourseItem[]; onClose: () => void; onSaved: (m: string) => void }) {
  const [f, setF] = useState<Form>(
    node
      ? { name: node.name, stage: node.stage, difficulty: node.difficulty, time: node.time, courseId: node.courseId ?? "", overview: node.overview, objectives: node.objectives.join("\n") }
      : { name: "", stage: "Beginner", difficulty: "Easy", time: "", courseId: "", overview: "", objectives: "" },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (f.name.trim().length < 2) found.name = "At least 2 characters";
    if (!f.time.trim()) found.time = "For example 2 weeks";
    const objectives = f.objectives.split("\n").map((x) => x.trim()).filter(Boolean);
    if (objectives.length > 8) found.objectives = "At most 8 objectives";
    setErrors(found);
    setGeneral("");
    if (Object.keys(found).length) return;
    setBusy(true);
    const body = { name: f.name.trim(), stage: f.stage, difficulty: f.difficulty, time: f.time.trim(), overview: f.overview.trim(), objectives, courseId: f.courseId || null };
    try {
      if (node) await api(`/roadmaps/${roadmapId}/nodes/${node.id}`, { method: "PATCH", body });
      else await api(`/roadmaps/${roadmapId}/nodes`, { method: "POST", body });
      onSaved(node ? "Topic updated" : "Topic added");
    } catch (err) {
      const r = readError(err);
      setErrors(r.fields);
      setGeneral(r.general);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Name" name="name" value={f.name} onChange={set("name")} error={errors.name} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SelectField label="Stage" name="stage" options={STAGES} value={f.stage} onChange={set("stage")} error={errors.stage} />
        <SelectField label="Difficulty" name="difficulty" options={LEVELS} value={f.difficulty} onChange={set("difficulty")} error={errors.difficulty} />
        <TextField label="Time" name="time" value={f.time} onChange={set("time")} error={errors.time} placeholder="2 weeks" />
      </div>
      <div>
        <label htmlFor="courseId" className="text-sm font-medium">Course for this topic</label>
        <select id="courseId" name="courseId" value={f.courseId} onChange={set("courseId")} aria-invalid={!!errors.courseId} className={`${fieldCls} h-10`}>
          <option value="">No course yet (shows as coming soon)</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}{c.status === "draft" ? " (draft)" : ""}</option>
          ))}
        </select>
        {errors.courseId ? <p className="mt-1 text-xs text-error">{errors.courseId}</p> : <p className="mt-1 text-xs text-muted-foreground">Finishing the course completes the topic for a member.</p>}
      </div>
      <TextAreaField label="Overview" name="overview" value={f.overview} onChange={set("overview")} error={errors.overview} />
      <TextAreaField label="Learning objectives" name="objectives" value={f.objectives} onChange={set("objectives")} error={errors.objectives} placeholder="One per line" />
      {general ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{general}</p> : null}
      <FormActions busy={busy} onCancel={onClose} submitLabel={node ? "Save changes" : "Add topic"} />
    </form>
  );
}

export function RoadmapEditor({ roadmapId }: { roadmapId: string }) {
  const { data, error, loading, reload } = useResource<RoadmapDetail>(`/roadmaps/${roadmapId}`);
  const courses = useResource<Page<CourseItem>>("/courses?status=all&limit=100");
  const [editing, setEditing] = useState<RoadmapNodeItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<RoadmapNodeItem | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [msg, setMsg] = useState("");

  const move = async (n: RoadmapNodeItem, direction: "up" | "down") => {
    try {
      await api(`/roadmaps/${roadmapId}/nodes/${n.id}/move`, { body: { direction } });
      setMsg("Order saved");
      reload();
    } catch (err) {
      setMsg(readError(err).general);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDelBusy(true);
    setDelError("");
    try {
      await api(`/roadmaps/${roadmapId}/nodes/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      setMsg("Topic deleted");
      reload();
    } catch (err) {
      setDelError(readError(err).general);
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="re-h">
      <Link href="/admin/roadmaps" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Roadmaps
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="re-h" className="text-lg font-semibold">{data?.title ?? "Roadmap"}</h2>
          {data ? (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Chip tone={data.status === "published" ? "green" : "amber"}>{data.status === "published" ? "Published" : "Draft"}</Chip>
              {data.track} · {data.nodes.length} topics
            </p>
          ) : null}
        </div>
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          Add topic
        </Button>
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground">{msg}</p>
      {error ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{error}</p> : null}
      {loading && !data ? <SkeletonRows label="Loading topics" /> : null}
      {data && data.nodes.length === 0 ? <p className="rounded-[12px] border bg-card p-8 text-center text-sm text-muted-foreground">No topics yet. Add the first topic and link a course to it.</p> : null}

      {STAGES.map((stage) => {
        const nodes = data?.nodes.filter((n) => n.stage === stage) ?? [];
        if (nodes.length === 0) return null;
        return (
          <div key={stage}>
            <h3 className="mb-2 text-sm font-semibold">{stage}</h3>
            <ul className="divide-y rounded-[12px] border bg-card">
              {nodes.map((n, i) => (
                <li key={n.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{n.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {n.difficulty} · {n.time} · {n.course ? n.course.title : "No course yet"}
                      {n.course?.status === "draft" ? " (draft, hidden from members)" : ""}
                    </p>
                  </div>
                  <IconButton label={`Move ${n.name} up`} disabled={i === 0} onClick={() => move(n, "up")}><ArrowUp className="h-4 w-4" /></IconButton>
                  <IconButton label={`Move ${n.name} down`} disabled={i === nodes.length - 1} onClick={() => move(n, "down")}><ArrowDown className="h-4 w-4" /></IconButton>
                  <IconButton label={`Edit ${n.name}`} onClick={() => setEditing(n)}><Pencil className="h-4 w-4" /></IconButton>
                  <IconButton label={`Delete ${n.name}`} danger onClick={() => { setDelError(""); setDeleting(n); }}><Trash2 className="h-4 w-4" /></IconButton>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing && editing !== "new" ? "Edit topic" : "New topic"}>
        {editing !== null ? (
          <NodeForm key={editing === "new" ? "new" : editing.id} roadmapId={roadmapId} node={editing === "new" ? null : editing} courses={courses.data?.items ?? []} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setMsg(m); reload(); }} />
        ) : null}
      </Modal>
      <ConfirmDelete open={deleting !== null} title={deleting?.name ?? ""} busy={delBusy} error={delError} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
    </section>
  );
}
