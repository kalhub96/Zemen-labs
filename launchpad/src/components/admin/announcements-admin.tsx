"use client";

import { useState } from "react";
import { Pencil, Pin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/auth/auth-fields";
import { api } from "@/lib/api";
import { eventFull, type AnnouncementItem, type Page } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { ConfirmDelete, FormActions, IconButton, Pager, readError, TextAreaField } from "./admin-ui";
import { SkeletonRows } from "@/components/ui/skeleton";

function Form({ item, onClose, onSaved }: { item: AnnouncementItem | null; onClose: () => void; onSaved: (m: string) => void }) {
  const [f, setF] = useState({ title: item?.title ?? "", body: item?.body ?? "", pinned: item?.pinned ?? false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (f.title.trim().length < 3) found.title = "At least 3 characters";
    if (f.body.trim().length < 3) found.body = "At least 3 characters";
    setErrors(found);
    setGeneral("");
    if (Object.keys(found).length) return;
    setBusy(true);
    const body = { title: f.title.trim(), body: f.body.trim(), pinned: f.pinned };
    try {
      if (item) await api(`/announcements/${item.id}`, { method: "PATCH", body });
      else await api("/announcements", { method: "POST", body });
      onSaved(item ? "Announcement updated" : "Announcement posted");
    } catch (err) {
      const r = readError(err);
      setErrors(r.fields);
      setGeneral(r.general);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Title" name="title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} error={errors.title} />
      <TextAreaField label="Message" name="body" rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} error={errors.body} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} className="h-4 w-4" />
        Pin to the top
      </label>
      {general ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{general}</p> : null}
      <FormActions busy={busy} onCancel={onClose} submitLabel={item ? "Save changes" : "Post"} />
    </form>
  );
}

const LIMIT = 10;

export function AnnouncementsAdmin() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AnnouncementItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<AnnouncementItem | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [msg, setMsg] = useState("");
  const { data, error, loading, reload } = useResource<Page<AnnouncementItem>>(`/announcements?limit=${LIMIT}&page=${page}`);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDelBusy(true);
    setDelError("");
    try {
      await api(`/announcements/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      setMsg("Announcement deleted");
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      reload();
    } catch (err) {
      setDelError(readError(err).general);
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="ann-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="ann-h" className="text-lg font-semibold">Announcements</h2>
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          New announcement
        </Button>
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground">{msg}</p>
      {error ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{error}</p> : null}
      <ul className="divide-y rounded-[12px] border bg-card">
        {data?.items.map((a) => (
          <li key={a.id} className="flex items-start gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {a.title}
                {a.pinned ? <Chip tone="purple"><Pin className="h-3 w-3" />Pinned</Chip> : null}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">{a.author} · {eventFull(a.createdAt)}</p>
            </div>
            <IconButton label={`Edit ${a.title}`} onClick={() => setEditing(a)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton label={`Delete ${a.title}`} danger onClick={() => { setDelError(""); setDeleting(a); }}><Trash2 className="h-4 w-4" /></IconButton>
          </li>
        ))}
      </ul>
      {loading && !data ? <SkeletonRows label="Loading announcements" /> : null}
      {data && data.items.length === 0 ? <p className="rounded-[12px] border bg-card p-8 text-center text-sm text-muted-foreground">No announcements yet. Members see them on their dashboard.</p> : null}
      {data ? <Pager page={page} total={data.total} limit={LIMIT} onPage={setPage} /> : null}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing && editing !== "new" ? "Edit announcement" : "New announcement"}>
        {editing !== null ? <Form key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setMsg(m); reload(); }} /> : null}
      </Modal>
      <ConfirmDelete open={deleting !== null} title={deleting?.title ?? ""} busy={delBusy} error={delError} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
    </section>
  );
}
