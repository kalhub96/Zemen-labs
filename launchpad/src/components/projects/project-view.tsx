"use client";

import { useRef, useState } from "react";
import { Check, Clock, GitBranch, Globe, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { useResource } from "@/lib/use-resource";
import { type SubmissionItem } from "@/lib/content";
import { readError } from "@/components/admin/admin-ui";

const MILESTONES = [
  { id: "m1", title: "Plan and set up", note: "Create the repo, choose the stack and sketch the screens." },
  { id: "m2", title: "Build the task list", note: "Show tasks in a list with a title, status and due date." },
  { id: "m3", title: "Add create, edit and delete", note: "Forms with validation and clear error messages." },
  { id: "m4", title: "Deploy and document", note: "Publish the app and write a README with screenshots." },
];

const INITIAL_TASKS = [
  { id: "t1", text: "Create the GitHub repository", done: false },
  { id: "t2", text: "Set up the project with Next.js and Tailwind", done: false },
  { id: "t3", text: "Design the task card component", done: false },
  { id: "t4", text: "Build the task list page", done: false },
  { id: "t5", text: "Add a form to create a task", done: false },
  { id: "t6", text: "Edit and delete tasks", done: false },
  { id: "t7", text: "Filter tasks by status", done: false },
  { id: "t8", text: "Write the README", done: false },
];

const REQUIREMENTS = [
  "Users can create, edit, complete and delete tasks",
  "Tasks have a title, description, due date and status",
  "The list can be filtered by status",
  "Forms validate input and show helpful errors",
  "The layout works on phones and laptops",
];

const SKILLS = ["React", "TypeScript", "Forms", "State management", "Git"];

const PROJECT_KEY = "task-manager";
type Status = "In progress" | "Waiting for review" | "Approved" | "Changes requested";
const statusTone: Record<Status, ChipTone> = { "In progress": "purple", "Waiting for review": "amber", Approved: "green", "Changes requested": "red" };

const GITHUB = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/;
const WEB = /^https?:\/\/[^\s.]+\.[^\s]+$/;

type Progress = { milestones: string[]; tasks: Task[] | null };
type Task = { id: string; text: string; done: boolean };

export function ProjectView() {
  const { data, error, reload } = useResource<{ items: SubmissionItem[] }>("/submissions/mine");
  const prog = useResource<Progress>(`/project-progress/${PROJECT_KEY}`);
  if (prog.error) return <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{prog.error}</p>;
  if (!prog.data) return <p role="status" className="text-sm text-muted-foreground">Loading project</p>;
  if (error) return <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{error}</p>;
  if (!data) return <p role="status" className="text-sm text-muted-foreground">Loading project</p>;
  const existing = data.items.find((i) => i.projectKey === PROJECT_KEY) ?? null;
  return <ProjectBody key={existing?.id ?? "none"} existing={existing} onSaved={reload} saved={prog.data} />;
}

function ProjectBody({ existing, onSaved, saved }: { existing: SubmissionItem | null; onSaved: () => void; saved: Progress }) {
  const [done, setDone] = useState<Record<string, boolean>>(() => Object.fromEntries(saved.milestones.map((m) => [m, true])));
  const [tasks, setTasks] = useState<Task[]>(saved.tasks ?? INITIAL_TASKS);
  const [saveError, setSaveError] = useState("");
  const nextId = useRef(saved.tasks ? saved.tasks.length + 100 : 100);

  const persist = (nextDone: Record<string, boolean>, nextTasks: Task[]) => {
    setDone(nextDone);
    setTasks(nextTasks);
    setSaveError("");
    api(`/project-progress/${PROJECT_KEY}`, { method: "PUT", body: { milestones: Object.keys(nextDone).filter((k) => nextDone[k]), tasks: nextTasks } }).catch(() => setSaveError("Could not save your progress. Check your connection."));
  };
  const [draft, setDraft] = useState("");
  const [repo, setRepo] = useState(existing?.repoUrl ?? "");
  const [live, setLive] = useState(existing?.liveUrl ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const status: Status = !existing ? "In progress" : existing.status === "approved" ? "Approved" : existing.status === "changes_requested" ? "Changes requested" : "Waiting for review";

  const mDone = MILESTONES.filter((m) => done[m.id]).length;
  const pct = Math.round((mDone / MILESTONES.length) * 100);
  const repoOk = GITHUB.test(repo.trim());
  const liveOk = live.trim() === "" || WEB.test(live.trim());
  const canSubmit = repoOk && liveOk && status !== "Approved" && !busy;

  const submit = async () => {
    setBusy(true);
    setProblem("");
    try {
      await api("/submissions", { method: "POST", body: { projectKey: PROJECT_KEY, repoUrl: repo.trim(), liveUrl: live.trim(), notes: notes.trim() } });
      onSaved();
    } catch (err) {
      const r = readError(err);
      setProblem(r.fields.repoUrl || r.fields.liveUrl || r.general);
    } finally {
      setBusy(false);
    }
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    persist(done, [...tasks, { id: "t" + (nextId.current++), text, done: false }]);
    setDraft("");
  };

  const card = "rounded-[12px] border bg-card p-5";
  const field = "h-10 w-full rounded-[8px] border bg-background pl-9 pr-3 text-sm";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted-foreground">Full Stack track · Intermediate stage project</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Task Management Application</h1>
          <Chip tone={statusTone[status]}>{status}</Chip>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip tone="amber">Intermediate</Chip>
          <Chip>
            <Clock className="h-3 w-3" />
            15 hours
          </Chip>
          {SKILLS.map((s) => (
            <Chip key={s} tone="blue">
              {s}
            </Chip>
          ))}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className={card} aria-labelledby="about-h">
            <h2 id="about-h" className="text-base font-semibold">About this project</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Build a small app for planning your day. You practise the full loop of a real feature: design the screen,
              manage state, validate forms and ship it to the web.
            </p>
            <h3 className="mt-4 text-sm font-medium">Prerequisites</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {["JavaScript", "React Fundamentals", "Git and GitHub"].map((p) => (
                <Chip key={p} tone="green">
                  <Check className="h-3 w-3" />
                  {p}
                </Chip>
              ))}
            </div>
            <h3 className="mt-4 text-sm font-medium">Requirements</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {REQUIREMENTS.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>

          <section className={card} aria-labelledby="ms-h">
            <div className="flex items-center justify-between gap-3">
              <h2 id="ms-h" className="text-base font-semibold">Milestones</h2>
              <span className="text-sm tabular-nums text-muted-foreground">
                {mDone} of {MILESTONES.length} done
              </span>
            </div>
            <Progress value={pct} label="Milestone progress" className="mt-3" />
            <ul className="mt-4 space-y-2">
              {MILESTONES.map((m, i) => (
                <li key={m.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-[10px] border p-3",
                      done[m.id] && "bg-chip-green/40",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={!!done[m.id]}
                      onChange={(e) => persist({ ...done, [m.id]: e.target.checked }, tasks)}
                      className="mt-1 h-4 w-4 accent-[var(--primary)]"
                    />
                    <span>
                      <span className="block text-sm font-medium">
                        {i + 1}. {m.title}
                      </span>
                      <span className="block text-xs text-muted-foreground">{m.note}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section className={card} aria-labelledby="tasks-h">
            <div className="flex items-center justify-between gap-3">
              <h2 id="tasks-h" className="text-base font-semibold">Task checklist</h2>
              <span className="text-sm tabular-nums text-muted-foreground">
                {tasks.filter((t) => t.done).length} of {tasks.length}
              </span>
            </div>
            <ul className="mt-3 divide-y">
              {tasks.map((t) => (
                <li key={t.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-2.5 text-sm">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={(e) => persist(done, tasks.map((x) => (x.id === t.id ? { ...x, done: e.target.checked } : x)))}
                      className="h-4 w-4 accent-[var(--primary)]"
                    />
                    <span className={t.done ? "text-muted-foreground line-through" : ""}>{t.text}</span>
                  </label>
                </li>
              ))}
            </ul>
            {saveError ? <p role="alert" className="mt-2 text-xs text-error">{saveError}</p> : null}
            <form onSubmit={addTask} className="mt-3 flex gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">New task</span>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Add a task"
                  className="h-10 w-full rounded-[8px] border bg-background px-3 text-sm"
                />
              </label>
              <Button type="submit">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          <section className={card} aria-labelledby="links-h">
            <h2 id="links-h" className="text-base font-semibold">Your project links</h2>
            <label className="mt-4 block">
              <span className="text-sm font-medium">GitHub repository</span>
              <span className="relative mt-1.5 block">
                <GitBranch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="url"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder="https://github.com/you/task-manager"
                  aria-invalid={touched && !repoOk}
                  className={field}
                />
              </span>
              {touched && !repoOk ? (
                <span className="mt-1 block text-xs text-error">Enter a GitHub repository link like https://github.com/you/task-manager</span>
              ) : null}
            </label>
            <label className="mt-4 block">
              <span className="text-sm font-medium">Live deployment</span>
              <span className="relative mt-1.5 block">
                <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="url"
                  value={live}
                  onChange={(e) => setLive(e.target.value)}
                  placeholder="https://your-app.vercel.app"
                  aria-invalid={!liveOk}
                  className={field}
                />
              </span>
              {!liveOk ? <span className="mt-1 block text-xs text-error">Enter a full web address that starts with https://</span> : null}
            </label>
          </section>

          <section className={card} aria-labelledby="notes-h">
            <h2 id="notes-h" className="text-base font-semibold">Note for your reviewer</h2>
            <label className="mt-3 block">
              <span className="sr-only">Note for your reviewer</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={5}
                placeholder="Decisions, blockers, things you want feedback on" maxLength={1000}
                className="w-full resize-y rounded-[8px] border bg-background p-3 text-sm"
              />
            </label>
            <p className="mt-1 text-xs text-muted-foreground">Sent with your submission.</p>
          </section>

          <section className={card} aria-labelledby="submit-h">
            <h2 id="submit-h" className="text-base font-semibold">Submission</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {status === "In progress"
                ? "Add a valid GitHub link to submit your project for review."
                : status === "Approved"
                  ? "A mentor approved your project."
                  : status === "Changes requested"
                    ? "Update your project, then resubmit it for review."
                    : "A mentor will review your project and leave feedback. You can still update it."}
            </p>
            {existing?.feedback ? (
              <div className="mt-3 rounded-[8px] border bg-raised/50 p-3 text-sm">
                <p className="font-medium">Mentor feedback</p>
                <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{existing.feedback}</p>
              </div>
            ) : null}
            {problem ? (
              <p role="alert" className="mt-3 text-sm text-error">
                {problem}
              </p>
            ) : null}
            <Button variant="primary" className="mt-4 w-full" disabled={!canSubmit} onClick={submit}>
              {busy ? "Sending" : status === "In progress" ? "Submit project" : status === "Approved" ? "Approved" : status === "Changes requested" ? "Resubmit project" : "Update submission"}
            </Button>
          </section>
        </aside>
      </div>
    </div>
  );
}
