"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/auth/auth-fields";
import { api } from "@/lib/api";
import { eventFull, KINDS, toLocalInput, type EventItem, type Page } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { ConfirmDelete, FormActions, IconButton, Pager, readError, SelectField, td, TextAreaField, th } from "./admin-ui";
import { SkeletonRows } from "@/components/ui/skeleton";

type Form = { title: string; kind: string; startsAt: string; place: string; description: string; capacity: string };

const EMPTY: Form = { title: "", kind: "Workshop", startsAt: "", place: "", description: "", capacity: "" };
const fromEvent = (e: EventItem): Form => ({ title: e.title, kind: e.kind, startsAt: toLocalInput(e.startsAt), place: e.place, description: e.description, capacity: e.capacity === null ? "" : String(e.capacity) });
const kindTone: Record<string, ChipTone> = { Workshop: "purple", Hackathon: "amber", "Study session": "blue" };

function validate(f: Form) {
  const e: Record<string, string> = {};
  if (f.title.trim().length < 3) e.title = "At least 3 characters";
  if (!f.startsAt || Number.isNaN(new Date(f.startsAt).getTime())) e.startsAt = "Pick a date and time";
  if (f.place.trim().length < 2) e.place = "At least 2 characters";
  if (f.capacity) {
    const n = Number(f.capacity);
    if (!Number.isInteger(n) || n < 1 || n > 10000) e.capacity = "A whole number from 1 to 10000, or leave empty";
  }
  return e;
}

function EventDialog({ event, onClose, onSaved }: { event: EventItem | "new" | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const editing = event && event !== "new" ? event : null;
  return (
    <Modal open={event !== null} onClose={onClose} title={editing ? "Edit event" : "New event"}>
      {event !== null ? <EventForm key={editing?.id ?? "new"} event={editing} onClose={onClose} onSaved={onSaved} /> : null}
    </Modal>
  );
}

function EventForm({ event, onClose, onSaved }: { event: EventItem | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [f, setF] = useState<Form>(event ? fromEvent(event) : EMPTY);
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
    const body = {
      title: f.title.trim(),
      kind: f.kind,
      startsAt: new Date(f.startsAt).toISOString(),
      place: f.place.trim(),
      description: f.description.trim(),
      capacity: f.capacity ? Number(f.capacity) : null,
    };
    try {
      if (event) await api(`/events/${event.id}`, { method: "PATCH", body });
      else await api("/events", { method: "POST", body });
      onSaved(event ? "Event updated" : "Event created");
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
        <SelectField label="Type" name="kind" options={KINDS} value={f.kind} onChange={set("kind")} error={errors.kind} />
        <TextField label="Date and time" name="startsAt" type="datetime-local" value={f.startsAt} onChange={set("startsAt")} error={errors.startsAt} />
      </div>
      <TextField label="Place" name="place" value={f.place} onChange={set("place")} error={errors.place} />
      <TextAreaField label="Description" name="description" value={f.description} onChange={set("description")} error={errors.description} />
      <TextField label="Capacity (optional)" name="capacity" type="number" min="1" step="1" value={f.capacity} onChange={set("capacity")} error={errors.capacity} />
      {general ? (
        <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">
          {general}
        </p>
      ) : null}
      <FormActions busy={busy} onCancel={onClose} submitLabel={event ? "Save changes" : "Create event"} />
    </form>
  );
}

const LIMIT = 10;

export function EventsAdmin() {
  const [when, setWhen] = useState("upcoming");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<EventItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<EventItem | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [msg, setMsg] = useState("");

  const { data, error, loading, reload } = useResource<Page<EventItem>>(`/events?when=${when}&limit=${LIMIT}&page=${page}`);

  const saved = (m: string) => {
    setEditing(null);
    setMsg(m);
    reload();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDelBusy(true);
    setDelError("");
    try {
      await api(`/events/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      setMsg("Event deleted");
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      reload();
    } catch (err) {
      setDelError(readError(err).general);
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="events-h">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="events-h" className="sr-only">
          Events
        </h2>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Show</span>
          <select
            value={when}
            onChange={(e) => {
              setWhen(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-[8px] border bg-background px-3 text-sm"
          >
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
            <option value="all">All</option>
          </select>
        </label>
        <Button variant="primary" className="ml-auto" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          New event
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
          <caption className="sr-only">Events</caption>
          <thead>
            <tr className="border-b">
              <th scope="col" className={th}>Event</th>
              <th scope="col" className={th}>When</th>
              <th scope="col" className={th}>Place</th>
              <th scope="col" className={th}>Going</th>
              <th scope="col" className={`${th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((ev) => (
              <tr key={ev.id} className="border-b last:border-0">
                <td className={td}>
                  <Chip tone={kindTone[ev.kind]}>{ev.kind}</Chip>
                  <p className="mt-1.5 font-medium">{ev.title}</p>
                </td>
                <td className={`${td} whitespace-nowrap`}>{eventFull(ev.startsAt)}</td>
                <td className={td}>{ev.place}</td>
                <td className={`${td} whitespace-nowrap tabular-nums`}>
                  {ev.going}
                  {ev.capacity !== null ? ` of ${ev.capacity}` : ""}
                  {ev.full ? <span className="ml-2 text-xs text-muted-foreground">Full</span> : null}
                </td>
                <td className={`${td} whitespace-nowrap text-right`}>
                  <IconButton label={`Edit ${ev.title}`} onClick={() => setEditing(ev)}>
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton label={`Delete ${ev.title}`} danger onClick={() => { setDelError(""); setDeleting(ev); }}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && !data ? <SkeletonRows label="Loading events" /> : null}
        {data && data.items.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No events here yet.</p> : null}
      </div>
      {data ? <Pager page={page} total={data.total} limit={LIMIT} onPage={setPage} /> : null}

      <EventDialog event={editing} onClose={() => setEditing(null)} onSaved={saved} />
      <ConfirmDelete open={deleting !== null} title={deleting?.title ?? ""} busy={delBusy} error={delError} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
    </section>
  );
}
