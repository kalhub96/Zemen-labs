"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api";
import { eventFull, SUBMISSION_LABEL, type Page, type SubmissionItem, type SubmissionStatus } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { Pager, readError, TextAreaField, td, th } from "./admin-ui";
import { SkeletonRows } from "@/components/ui/skeleton";

const tone: Record<SubmissionStatus, ChipTone> = { submitted: "amber", approved: "green", changes_requested: "red" };
const LIMIT = 10;

function ReviewForm({ item, onClose, onSaved }: { item: SubmissionItem; onClose: () => void; onSaved: (m: string) => void }) {
  const [feedback, setFeedback] = useState(item.feedback);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<SubmissionStatus | null>(null);

  const decide = async (status: "approved" | "changes_requested") => {
    setError("");
    if (status === "changes_requested" && feedback.trim().length < 3) {
      setError("Tell the member what to change");
      return;
    }
    setBusy(status);
    try {
      await api(`/submissions/${item.id}`, { method: "PATCH", body: { status, feedback: feedback.trim() } });
      onSaved(status === "approved" ? "Project approved" : "Changes requested");
    } catch (err) {
      const r = readError(err);
      setError(r.fields.feedback || r.general);
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-sm">
        <p className="font-medium">{item.member?.name}</p>
        <p className="text-muted-foreground">{item.member?.email}</p>
      </div>
      <ul className="space-y-1 text-sm">
        <li>
          <a href={item.repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
            GitHub repository <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        </li>
        {item.liveUrl ? (
          <li>
            <a href={item.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
              Live deployment <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          </li>
        ) : null}
      </ul>
      {item.notes ? (
        <div>
          <p className="text-sm font-medium">Note from the member</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{item.notes}</p>
        </div>
      ) : null}
      <TextAreaField label="Feedback" name="feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} maxLength={1000} placeholder="What went well and what to improve" />
      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button disabled={busy !== null} onClick={() => decide("changes_requested")}>
          {busy === "changes_requested" ? "Saving" : "Request changes"}
        </Button>
        <Button variant="primary" disabled={busy !== null} onClick={() => decide("approved")}>
          {busy === "approved" ? "Saving" : "Approve"}
        </Button>
      </div>
    </div>
  );
}

export function SubmissionsAdmin() {
  const [status, setStatus] = useState("submitted");
  const [page, setPage] = useState(1);
  const [reviewing, setReviewing] = useState<SubmissionItem | null>(null);
  const [msg, setMsg] = useState("");
  const { data, error, loading, reload } = useResource<Page<SubmissionItem>>(`/submissions?status=${status}&limit=${LIMIT}&page=${page}`);

  const saved = (m: string) => {
    setReviewing(null);
    setMsg(m);
    reload();
  };

  return (
    <section className="space-y-4" aria-labelledby="subs-h">
      <h2 id="subs-h" className="sr-only">
        Submitted projects
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Show</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
              setMsg("");
            }}
            className="h-10 rounded-[8px] border bg-background px-3 text-sm"
          >
            <option value="submitted">Waiting for review</option>
            <option value="changes_requested">Changes requested</option>
            <option value="approved">Approved</option>
            <option value="all">All</option>
          </select>
        </label>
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
          <caption className="sr-only">Submitted projects</caption>
          <thead className="border-b bg-raised/50">
            <tr>
              <th scope="col" className={th}>Member</th>
              <th scope="col" className={th}>Project</th>
              <th scope="col" className={th}>Submitted</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={`${th} text-right`}>Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {data?.items.map((s) => (
              <tr key={s.id}>
                <td className={td}>
                  <p className="font-medium">{s.member?.name}</p>
                  <p className="text-xs text-muted-foreground">{s.member?.email}</p>
                </td>
                <td className={td}>{s.projectTitle}</td>
                <td className={`${td} whitespace-nowrap text-muted-foreground`}>{eventFull(s.submittedAt)}</td>
                <td className={td}>
                  <Chip tone={tone[s.status]}>{SUBMISSION_LABEL[s.status]}</Chip>
                </td>
                <td className={`${td} text-right`}>
                  <Button onClick={() => setReviewing(s)} aria-label={`Review ${s.projectTitle} by ${s.member?.name}`}>
                    {s.status === "submitted" ? "Review" : "Open"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && !data ? <SkeletonRows label="Loading projects" /> : null}
        {data && data.items.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">Nothing here yet.</p> : null}
      </div>
      {data ? <Pager page={page} total={data.total} limit={LIMIT} onPage={setPage} /> : null}
      <Modal open={reviewing !== null} onClose={() => setReviewing(null)} title="Review project">
        {reviewing ? <ReviewForm key={reviewing.id} item={reviewing} onClose={() => setReviewing(null)} onSaved={saved} /> : null}
      </Modal>
    </section>
  );
}
