"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ListTree, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/auth/auth-fields";
import { api } from "@/lib/api";
import { TRACKS, type RoadmapSummary } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { ConfirmDelete, FormActions, IconButton, readError, SelectField, td, TextAreaField, th } from "./admin-ui";
import { SkeletonRows } from "@/components/ui/skeleton";

function Form({ item, onClose, onSaved }: { item: RoadmapSummary | null; onClose: () => void; onSaved: (m: string) => void }) {
  const [f, setF] = useState({ title: item?.title ?? "", track: item?.track ?? "Full Stack", summary: item?.summary ?? "", status: item?.status ?? "draft" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (f.title.trim().length < 3) found.title = "At least 3 characters";
    setErrors(found);
    setGeneral("");
    if (Object.keys(found).length) return;
    setBusy(true);
    const body = { ...f, title: f.title.trim(), summary: f.summary.trim() };
    try {
      if (item) await api(`/roadmaps/${item.id}`, { method: "PATCH", body });
      else await api("/roadmaps", { method: "POST", body });
      onSaved(item ? "Roadmap updated" : "Roadmap created");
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField label="Track" name="track" options={TRACKS} value={f.track} onChange={set("track")} error={errors.track} />
        <SelectField label="Status" name="status" options={["draft", "published"]} value={f.status} onChange={set("status")} error={errors.status} />
      </div>
      <TextAreaField label="Summary" name="summary" value={f.summary} onChange={set("summary")} error={errors.summary} />
      <p className="text-xs text-muted-foreground">Add topics after you save. Members only see published roadmaps.</p>
      {general ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{general}</p> : null}
      <FormActions busy={busy} onCancel={onClose} submitLabel={item ? "Save changes" : "Create roadmap"} />
    </form>
  );
}

export function RoadmapsAdmin() {
  const { data, error, loading, reload } = useResource<{ items: RoadmapSummary[] }>("/roadmaps?status=all");
  const [editing, setEditing] = useState<RoadmapSummary | "new" | null>(null);
  const [deleting, setDeleting] = useState<RoadmapSummary | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [msg, setMsg] = useState("");

  const toggle = async (m: RoadmapSummary) => {
    try {
      await api(`/roadmaps/${m.id}`, { method: "PATCH", body: { status: m.status === "published" ? "draft" : "published" } });
      setMsg(m.status === "published" ? "Roadmap moved to drafts" : "Roadmap published");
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
      await api(`/roadmaps/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      setMsg("Roadmap deleted");
      reload();
    } catch (err) {
      setDelError(readError(err).general);
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="rm-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="rm-h" className="text-lg font-semibold">Roadmaps</h2>
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          New roadmap
        </Button>
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground">{msg}</p>
      {error ? <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{error}</p> : null}
      <div className="overflow-x-auto rounded-[12px] border bg-card">
        <table className="w-full min-w-[560px] text-sm">
          <caption className="sr-only">Roadmaps</caption>
          <thead>
            <tr className="border-b">
              <th scope="col" className={th}>Roadmap</th>
              <th scope="col" className={th}>Topics</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={`${th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((m) => (
              <tr key={m.id} className="border-b last:border-0">
                <td className={td}>
                  <p className="font-medium">{m.title}</p>
                  <p className="text-xs text-muted-foreground">{m.track}</p>
                </td>
                <td className={`${td} text-muted-foreground`}>{m.nodeCount}</td>
                <td className={td}><Chip tone={m.status === "published" ? "green" : "amber"}>{m.status === "published" ? "Published" : "Draft"}</Chip></td>
                <td className={`${td} whitespace-nowrap text-right`}>
                  <Link href={`/admin/roadmaps/${m.id}`} aria-label={`Topics in ${m.title}`} title="Topics" className="inline-grid h-8 w-8 place-items-center rounded-[6px] text-muted-foreground transition-colors hover:bg-raised hover:text-foreground">
                    <ListTree className="h-4 w-4" />
                  </Link>
                  <IconButton label={m.status === "published" ? `Move ${m.title} to drafts` : `Publish ${m.title}`} onClick={() => toggle(m)}>{m.status === "published" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</IconButton>
                  <IconButton label={`Edit ${m.title}`} onClick={() => setEditing(m)}><Pencil className="h-4 w-4" /></IconButton>
                  <IconButton label={`Delete ${m.title}`} danger onClick={() => { setDelError(""); setDeleting(m); }}><Trash2 className="h-4 w-4" /></IconButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && !data ? <SkeletonRows label="Loading roadmaps" /> : null}
        {data && data.items.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No roadmaps yet. Create the first one.</p> : null}
      </div>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing && editing !== "new" ? "Edit roadmap" : "New roadmap"}>
        {editing !== null ? <Form key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setMsg(m); reload(); }} /> : null}
      </Modal>
      <ConfirmDelete open={deleting !== null} title={deleting?.title ?? ""} busy={delBusy} error={delError} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
    </section>
  );
}
