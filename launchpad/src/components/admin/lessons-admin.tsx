"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LessonBody } from "@/components/lesson/lesson-body";
import { Chip } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/auth/auth-fields";
import { api } from "@/lib/api";
import type { CourseItem, LessonItem } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { ConfirmDelete, FormActions, IconButton, readError, TextAreaField } from "./admin-ui";
import { SkeletonRows } from "@/components/ui/skeleton";

type Form = { title: string; minutes: string; body: string };

function LessonForm({ courseId, lesson, onClose, onSaved }: { courseId: string; lesson: LessonItem | null; onClose: () => void; onSaved: (m: string) => void }) {
  const [f, setF] = useState<Form>(lesson ? { title: lesson.title, minutes: String(lesson.minutes), body: lesson.body ?? "" } : { title: "", minutes: "20", body: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (f.title.trim().length < 2) found.title = "At least 2 characters";
    const minutes = Number(f.minutes);
    if (!f.minutes || !Number.isInteger(minutes) || minutes < 1 || minutes > 600) found.minutes = "A whole number from 1 to 600";
    setErrors(found);
    setGeneral("");
    if (Object.keys(found).length) return;
    setBusy(true);
    const body = { title: f.title.trim(), minutes, body: f.body.trim() };
    try {
      if (lesson) await api(`/courses/${courseId}/lessons/${lesson.id}`, { method: "PATCH", body });
      else await api(`/courses/${courseId}/lessons`, { method: "POST", body });
      onSaved(lesson ? "Lesson updated" : "Lesson added");
    } catch (err) {
      const r = readError(err);
      setErrors(r.fields);
      setGeneral(r.general);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Title" name="title" value={f.title} onChange={set("title")} error={errors.title} />
      <TextField label="Minutes" name="minutes" type="number" min="1" step="1" value={f.minutes} onChange={set("minutes")} error={errors.minutes} />
      <TextAreaField label="Lesson text" name="body" rows={10} value={f.body} onChange={set("body")} error={errors.body} placeholder="Explain the idea, show an example, finish with a small task." />
      <details className="rounded-[8px] border bg-raised/50 px-3 py-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">Formatting help</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>## Heading and ### Subheading, a blank line between paragraphs</li>
          <li>Lists start with - or 1. and `code` and **bold** work inline</li>
          <li>Callouts: a line starting with &gt; Tip: or &gt; Note: or &gt; Warning:</li>
          <li>Code: three backticks and a language (html css js ts jsx bash sql json text), then three backticks to close</li>
          <li>Live editor students can run: three backticks followed by the word live, HTML with style and script inside, three backticks to close</li>
          <li>YouTube video on its own line: @video https://www.youtube.com/watch?v=ID | Caption</li>
        </ul>
      </details>
      {f.body.trim() ? (
        <details className="rounded-[8px] border px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">Preview</summary>
          <div className="mt-3 text-sm"><LessonBody text={f.body} /></div>
        </details>
      ) : null}
      {general ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{general}</p> : null}
      <FormActions busy={busy} onCancel={onClose} submitLabel={lesson ? "Save changes" : "Add lesson"} />
    </form>
  );
}

export function LessonsAdmin({ courseId }: { courseId: string }) {
  const course = useResource<CourseItem>(`/courses/${courseId}`);
  const { data, error, loading, reload } = useResource<{ items: LessonItem[] }>(`/courses/${courseId}/lessons`);
  const [editing, setEditing] = useState<LessonItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<LessonItem | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [msg, setMsg] = useState("");

  const refresh = (m: string) => {
    setMsg(m);
    course.reload();
    reload();
  };

  const move = async (l: LessonItem, direction: "up" | "down") => {
    try {
      await api(`/courses/${courseId}/lessons/${l.id}/move`, { body: { direction } });
      refresh("Order saved");
    } catch (err) {
      setMsg(readError(err).general);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDelBusy(true);
    setDelError("");
    try {
      await api(`/courses/${courseId}/lessons/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      refresh("Lesson deleted");
    } catch (err) {
      setDelError(readError(err).general);
    } finally {
      setDelBusy(false);
    }
  };

  const c = course.data;
  const items = data?.items ?? [];

  return (
    <section className="space-y-4" aria-labelledby="lessons-h">
      <Link href="/admin/courses" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Courses
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="lessons-h" className="text-lg font-semibold">{c ? c.title : "Lessons"}</h2>
          {c ? (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Chip tone={c.status === "published" ? "green" : "amber"}>{c.status === "published" ? "Published" : "Draft"}</Chip>
              {c.lessons} lessons · {c.hours} hours
            </p>
          ) : null}
        </div>
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          Add lesson
        </Button>
      </div>

      <p role="status" className="min-h-4 text-xs text-muted-foreground">{msg}</p>
      {error || course.error ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{error || course.error}</p> : null}

      <ol className="divide-y rounded-[12px] border bg-card">
        {items.map((l, i) => (
          <li key={l.id} className="flex items-center gap-3 px-4 py-3">
            <span className="w-6 text-sm tabular-nums text-muted-foreground">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{l.title}</p>
              <p className="text-xs text-muted-foreground">{l.minutes} minutes{l.body ? "" : " · no text yet"}</p>
            </div>
            <IconButton label={`Move ${l.title} up`} disabled={i === 0} onClick={() => move(l, "up")}><ArrowUp className="h-4 w-4" /></IconButton>
            <IconButton label={`Move ${l.title} down`} disabled={i === items.length - 1} onClick={() => move(l, "down")}><ArrowDown className="h-4 w-4" /></IconButton>
            <IconButton label={`Edit ${l.title}`} onClick={() => setEditing(l)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton label={`Delete ${l.title}`} danger onClick={() => { setDelError(""); setDeleting(l); }}><Trash2 className="h-4 w-4" /></IconButton>
          </li>
        ))}
      </ol>
      {loading && !data ? <SkeletonRows label="Loading lessons" /> : null}
      {data && items.length === 0 ? <p className="rounded-[12px] border bg-card p-8 text-center text-sm text-muted-foreground">No lessons yet. Add the first lesson, then publish the course.</p> : null}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing && editing !== "new" ? "Edit lesson" : "New lesson"}>
        {editing !== null ? (
          <LessonForm key={editing === "new" ? "new" : editing.id} courseId={courseId} lesson={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); refresh(m); }} />
        ) : null}
      </Modal>
      <ConfirmDelete open={deleting !== null} title={deleting?.title ?? ""} busy={delBusy} error={delError} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
    </section>
  );
}
