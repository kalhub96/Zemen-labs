"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleDot, Clock, Lock, Maximize2, Search, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { STAGES, type NodeState, type RoadmapDetail, type RoadmapNodeItem, type RoadmapSummary } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { SkeletonPage } from "@/components/ui/skeleton";

const stateLabel: Record<NodeState, string> = {
  locked: "Locked",
  available: "Available",
  "in-progress": "In progress",
  completed: "Completed",
  soon: "Coming soon",
};

const stateTone: Record<NodeState, ChipTone> = {
  locked: "neutral",
  available: "blue",
  "in-progress": "purple",
  completed: "green",
  soon: "neutral",
};

const nodeStyle: Record<NodeState, string> = {
  completed: "border-success bg-chip-green text-chip-green-fg",
  "in-progress": "border-primary bg-chip-purple text-chip-purple-fg",
  available: "border-primary bg-card text-foreground hover:bg-raised",
  locked: "border-dashed bg-raised text-muted-foreground",
  soon: "border-dashed bg-raised text-muted-foreground",
};

function StateIcon({ state }: { state: NodeState }) {
  if (state === "completed") return <Check className="h-4 w-4" />;
  if (state === "soon") return <Clock className="h-4 w-4" />;
  if (state === "locked") return <Lock className="h-4 w-4" />;
  if (state === "in-progress") return <CircleDot className="h-4 w-4" />;
  return <span className="h-3 w-3 rounded-full border-2 border-primary" />;
}

export function RoadmapView() {
  const list = useResource<{ items: RoadmapSummary[] }>("/roadmaps");
  const [pick, setPick] = useState("");

  if (list.error) return <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{list.error}</p>;
  if (!list.data) return <SkeletonPage label="Loading roadmaps" />;
  const items = list.data.items;
  if (items.length === 0) {
    return (
      <div className="rounded-[12px] border bg-card p-10 text-center">
        <p className="font-medium">No roadmaps yet</p>
        <p className="mt-1 text-sm text-muted-foreground">Your club has not published a roadmap. Check back soon.</p>
        <Button href="/courses" variant="primary" className="mt-4">Explore courses</Button>
      </div>
    );
  }
  const id = items.some((r) => r.id === pick) ? pick : items[0]!.id;
  return (
    <div className="space-y-4">
      {items.length > 1 ? (
        <div role="tablist" aria-label="Roadmaps" className="flex flex-wrap gap-2">
          {items.map((r) => (
            <button key={r.id} role="tab" aria-selected={r.id === id} onClick={() => setPick(r.id)} className={cn("rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", r.id === id ? "border-primary bg-chip-purple text-chip-purple-fg" : "hover:bg-raised")}>
              {r.title}
            </button>
          ))}
        </div>
      ) : null}
      <RoadmapMap key={id} id={id} />
    </div>
  );
}

function RoadmapMap({ id }: { id: string }) {
  const { data, error } = useResource<RoadmapDetail>(`/roadmaps/${id}`);
  if (error) return <p role="alert" className="text-sm text-error">{error}</p>;
  if (!data) return <SkeletonPage label="Loading roadmap" />;
  return <Board map={data} />;
}

function Board({ map }: { map: RoadmapDetail }) {
  const router = useRouter();
  const nodes = map.nodes;
  const [selectedId, setSelectedId] = useState(() => (nodes.find((n) => n.state === "in-progress") ?? nodes.find((n) => n.state === "available") ?? nodes[0])?.id ?? "");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<NodeState | "all">("all");
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const startId = nodes.some((n) => n.state === "in-progress" || n.state === "completed") ? null : (nodes.find((n) => n.state === "available")?.id ?? null);
  const selected = nodes.find((n) => n.id === selectedId) ?? null;
  const done = map.done;
  const total = map.topics;
  const pct = map.progress;

  const visible = useMemo(
    () => nodes.filter((n) => n.name.toLowerCase().includes(q.trim().toLowerCase()) && (filter === "all" || n.state === filter)),
    [nodes, q, filter],
  );

  const open = async (n: RoadmapNodeItem) => {
    if (!n.courseId) return;
    setProblem("");
    if (n.state === "available") {
      setBusy(true);
      try {
        await api("/enrollments", { body: { courseId: n.courseId } });
      } catch {
        setProblem("Could not start the course. Try again.");
        setBusy(false);
        return;
      }
    }
    router.push(`/learning/${n.courseId}`);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{map.title}</h2>
        {map.summary ? <p className="text-sm text-muted-foreground">{map.summary}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-[12px] border bg-card p-3">
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search topics</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            placeholder="Search topics"
            className="h-9 w-full rounded-[8px] border bg-background pl-9 pr-3 text-sm"
          />
        </label>
        <select
          aria-label="Filter by state"
          value={filter}
          onChange={(e) => setFilter(e.target.value as NodeState | "all")}
          className="h-9 rounded-[8px] border bg-background px-3 text-sm"
        >
          <option value="all">All states</option>
          {(Object.keys(stateLabel) as NodeState[]).map((s) => (
            <option key={s} value={s}>
              {stateLabel[s]}
            </option>
          ))}
        </select>
        <div className="inline-flex items-center rounded-[8px] border">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))} className="grid h-9 w-9 place-items-center hover:bg-raised">
            <ZoomOut className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Fit to view" onClick={() => setZoom(1)} className="grid h-9 w-9 place-items-center border-x hover:bg-raised">
            <Maximize2 className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(1)))} className="grid h-9 w-9 place-items-center hover:bg-raised">
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
        <div className="flex min-w-[180px] items-center gap-3">
          <Progress value={pct} label="Roadmap progress" className="flex-1" />
          <span className="whitespace-nowrap text-sm tabular-nums">
            {done} of {total} topics, {pct}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div
          className="max-h-[70vh] overflow-auto rounded-[12px] border bg-background p-6"
          style={{ backgroundImage: "radial-gradient(var(--track) 1px, transparent 1px)", backgroundSize: "20px 20px" }}
        >
          <div style={{ transform: `scale(${zoom})`, transformOrigin: "top left", width: `${100 / zoom}%` }}>
            {STAGES.map((stage) => {
              const items = visible.filter((n) => n.stage === stage);
              if (items.length === 0) return null;
              return (
                <section key={stage} className="relative pb-8 pl-8 last:pb-0" aria-label={`${stage} stage`}>
                  <span className="absolute bottom-0 left-[11px] top-3 w-0.5 bg-chip-purple-fg/30" aria-hidden="true" />
                  <span className="absolute left-0 top-1 grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground" aria-hidden="true">
                    {STAGES.indexOf(stage) + 1}
                  </span>
                  <h2 className="mb-3 text-sm font-semibold">{stage}</h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => setSelectedId(n.id)}
                        aria-pressed={selectedId === n.id}
                        className={cn(
                          "rounded-[12px] border-2 p-3 text-left transition-colors",
                          nodeStyle[n.state],
                          selectedId === n.id && "ring-2 ring-primary ring-offset-2 ring-offset-background",
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-medium">{n.name}</span>
                          <StateIcon state={n.state} />
                        </span>
                        <span className="mt-1 block text-xs opacity-80">
                          {n.difficulty} · {n.time}
                        </span>
                        {n.id === startId ? <span className="mt-2 inline-block rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">Start here</span> : null}
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
            {visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No topics match.</p>
            ) : null}
          </div>
        </div>

        <aside className="rounded-[12px] border bg-card p-5" aria-label="Topic details">
          {selected ? (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{selected.name}</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Chip tone={stateTone[selected.state]}>{stateLabel[selected.state]}</Chip>
                    <Chip>{selected.stage}</Chip>
                    <Chip>{selected.time}</Chip>
                  </div>
                </div>
                <button type="button" aria-label="Close details" onClick={() => setSelectedId("")} className="grid h-8 w-8 place-items-center rounded-[8px] text-muted-foreground hover:bg-raised lg:hidden">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-5 text-sm">
                {selected.overview ? (
                  <section>
                    <h3 className="font-medium">Overview</h3>
                    <p className="mt-1 text-muted-foreground">{selected.overview}</p>
                  </section>
                ) : null}
                {selected.objectives.length > 0 ? (
                  <section>
                    <h3 className="font-medium">Learning objectives</h3>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                      {selected.objectives.map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {selected.course ? (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                    <dt className="text-muted-foreground">Related course</dt>
                    <dd>{selected.course.title}</dd>
                    <dt className="text-muted-foreground">Lessons</dt>
                    <dd>{selected.course.lessons}</dd>
                    {selected.state === "in-progress" ? (<><dt className="text-muted-foreground">Your progress</dt><dd>{selected.progress}%</dd></>) : null}
                  </dl>
                ) : null}
                {selected.state === "locked" ? <p className="text-muted-foreground">Finish the earlier stage to unlock this topic.</p> : null}
                {selected.state === "soon" ? <p className="text-muted-foreground">The course for this topic is coming soon.</p> : null}
              </div>
              {problem ? <p role="alert" className="mt-3 text-sm text-error">{problem}</p> : null}
              {selected.courseId && selected.state !== "locked" && selected.state !== "soon" ? (
                <Button variant="primary" className="mt-6 w-full" disabled={busy} onClick={() => open(selected)}>
                  {selected.state === "completed" ? "Review course" : selected.state === "in-progress" ? "Continue course" : "Start course"}
                </Button>
              ) : null}
              {selected.state === "completed" ? (
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-success">
                  <Check className="h-4 w-4" /> Completed
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Select a topic to see its details.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
