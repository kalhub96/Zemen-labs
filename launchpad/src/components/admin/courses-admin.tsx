"use client";

import { useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/auth/auth-fields";
import { api } from "@/lib/api";
import { DIFFICULTIES, FORMATS, TRACKS, type CourseItem, type Page } from "@/lib/content";
import { useDebounced, useResource } from "@/lib/use-resource";
import { ConfirmDelete, FormActions, IconButton, Pager, readError, SelectField, td, TextAreaField, th } from "./admin-ui";

type Form = { title: string; summary: string; track: string; difficulty: string; format: string; hours: string; lessons: string; author: string; status: string };

const EMPTY: Form = { title: "", summary: "", track: "Full Stack", difficulty: "Beginner", format: "Interactive", hours: "", lessons: "", author: "Zemen Labs mentors", status: "draft" };
const fromCourse = (c: CourseItem): Form => ({ ...c, hours: String(c.hours), lessons: String(c.lessons) });

function validate(f: Form) {
  const e: Record<string, string> = {};
  if (f.title.trim().length < 3) e.title = "At least 3 characters";
  if (f.summary.trim().length < 10) e.summary = "At least 10 characters";
  const hours = Number(f.hours);
  if (!f.hours || !(hours >= 0.5 && hours <= 200)) e.hours = "Between 0.5 and 200 hours";
  const lessons = Number(f.lessons);
  if (!f.lessons || !Number.isInteger(lessons) || lessons < 1 || lessons > 500) e.lessons = "A whole number from 1 to 500";
  if (f.author.trim().length < 2) e.author = "At least 2 characters";
  return e;
}

function CourseDialog({ course, onClose, onSaved }: { course: CourseItem | "new" | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const editing = course && course !== "new" ? course : null;
  return (
    <Modal open={course !== null} onClose={onClose} title={editing ? "Edit course" : "New course"}>
      {course !== null ? <CourseForm key={editing?.id ?? "new"} course={editing} onClose={onClose} onSaved={onSaved} /> : null}
    </Modal>
  );
}

function CourseForm({ course, onClose, onSaved }: { course: CourseItem | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [f, setF] = useState<Form>(course ? fromCourse(course) : EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(f);
    setErrors(found);
    setGeneral("");
    if (Object.keys(found).length) return;
    setBusy(true);
    const body = { ...f, title: f.title.trim(), summary: f.summary.trim(), author: f.author.trim(), hours: Number(f.hours), lessons: Number(f.lessons) };
    try {
      if (course) await api(`/courses/${course.id}`, { method: "PATCH", body });
      else await api("/courses", { method: "POST", body });
      onSaved(course ? "Course updated" : "Course created");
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
      <TextAreaField label="Summary" name="summary" value={f.summary} onChange={set("summary")} error={errors.summary} />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField label="Track" name="track" options={TRACKS} value={f.track} onChange={set("track")} error={errors.track} />
        <SelectField label="Difficulty" name="difficulty" options={DIFFICULTIES} value={f.difficulty} onChange={set("difficulty")} error={errors.difficulty} />
        <SelectField label="Format" name="format" options={FORMATS} value={f.format} onChange={set("format")} error={errors.format} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Hours" name="hours" type="number" step="0.5" min="0.5" value={f.hours} onChange={set("hours")} error={errors.hours} />
        <TextField label="Lessons" name="lessons" type="number" step="1" min="1" value={f.lessons} onChange={set("lessons")} error={errors.lessons} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Author" name="author" value={f.author} onChange={set("author")} error={errors.author} />
        <SelectField label="Status" name="status" options={["draft", "published"]} value={f.status} onChange={set("status")} error={errors.status} />
      </div>
      <p className="text-xs text-muted-foreground">Drafts are visible to admins only. Publish when the course is ready.</p>
      {general ? (
        <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">
          {general}
        </p>
      ) : null}
      <FormActions busy={busy} onCancel={onClose} submitLabel={course ? "Save changes" : "Create course"} />
    </form>
  );
}

const LIMIT = 10;

export function CoursesAdmin() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const search = useDebounced(q.trim());
  const [editing, setEditing] = useState<CourseItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<CourseItem | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [msg, setMsg] = useState("");

  const { data, error, loading, reload } = useResource<Page<CourseItem>>(`/courses?status=${status}&limit=${LIMIT}&page=${page}&q=${encodeURIComponent(search)}`);

  const saved = (m: string) => {
    setEditing(null);
    setMsg(m);
    reload();
  };

  const togglePublish = async (c: CourseItem) => {
    try {
      await api(`/courses/${c.id}`, { method: "PATCH", body: { status: c.status === "published" ? "draft" : "published" } });
      setMsg(c.status === "published" ? "Course moved to drafts" : "Course published");
      reload();
    } catch (err) {
      setMsg(readError(err).general || "Could not update the course");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDelBusy(true);
    setDelError("");
    try {
      await api(`/courses/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      setMsg("Course deleted");
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      reload();
    } catch (err) {
      setDelError(readError(err).general);
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="courses-h">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="courses-h" className="sr-only">
          Courses
        </h2>
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search courses</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search courses"
            className="h-10 w-full rounded-[8px] border bg-background pl-9 pr-3 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Show</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-[8px] border bg-background px-3 text-sm"
          >
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </label>
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          New course
        </Button>
      </div>

      <p role="status" className="min-h-4 text-xs text-muted-foreground">
        {msg}
      </p>
      {error ? (
        <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">
          {error}
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-[12px] border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">Courses</caption>
          <thead>
            <tr className="border-b">
              <th scope="col" className={th}>Course</th>
              <th scope="col" className={th}>Track</th>
              <th scope="col" className={th}>Length</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={`${th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((c) => (
              <tr key={c.id} className="border-b last:border-0">
                <td className={td}>
                  <p className="font-medium">{c.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{c.summary}</p>
                </td>
                <td className={td}>
                  {c.track}
                  <p className="text-xs text-muted-foreground">{c.difficulty} · {c.format}</p>
                </td>
                <td className={`${td} whitespace-nowrap text-muted-foreground`}>{c.hours} h · {c.lessons} lessons</td>
                <td className={td}>
                  <Chip tone={c.status === "published" ? "green" : "amber"}>{c.status === "published" ? "Published" : "Draft"}</Chip>
                </td>
                <td className={`${td} whitespace-nowrap text-right`}>
                  <IconButton label={c.status === "published" ? `Move ${c.title} to drafts` : `Publish ${c.title}`} onClick={() => togglePublish(c)}>
                    {c.status === "published" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </IconButton>
                  <IconButton label={`Edit ${c.title}`} onClick={() => setEditing(c)}>
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton label={`Delete ${c.title}`} danger onClick={() => { setDelError(""); setDeleting(c); }}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && !data ? <p role="status" className="p-6 text-center text-sm text-muted-foreground">Loading courses</p> : null}
        {data && data.items.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">{search || status !== "all" ? "No courses match this search." : "No courses yet. Create the first one."}</p>
        ) : null}
      </div>
      {data ? <Pager page={page} total={data.total} limit={LIMIT} onPage={setPage} /> : null}

      <CourseDialog course={editing} onClose={() => setEditing(null)} onSaved={saved} />
      <ConfirmDelete open={deleting !== null} title={deleting?.title ?? ""} busy={delBusy} error={delError} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
    </section>
  );
}
