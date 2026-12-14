"use client";

import { useMemo, useState } from "react";
import { Check, CircleDot, Lock, Maximize2, Search, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { DETAIL, NODES, STAGES, type NodeState, type RoadmapNode } from "@/lib/roadmap";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";

const stateLabel: Record<NodeState, string> = {
  locked: "Locked",
  available: "Available",
  "in-progress": "In progress",
  completed: "Completed",
};

const stateTone: Record<NodeState, ChipTone> = {
  locked: "neutral",
  available: "blue",
  "in-progress": "purple",
  completed: "green",
};

const nodeStyle: Record<NodeState, string> = {
  completed: "border-success bg-chip-green text-chip-green-fg",
  "in-progress": "border-primary bg-chip-purple text-chip-purple-fg",
  available: "border-primary bg-card text-foreground hover:bg-raised",
  locked: "border-dashed bg-raised text-muted-foreground",
};

function StateIcon({ state }: { state: NodeState }) {
  if (state === "completed") return <Check className="h-4 w-4" />;
  if (state === "locked") return <Lock className="h-4 w-4" />;
  if (state === "in-progress") return <CircleDot className="h-4 w-4" />;
  return <span className="h-3 w-3 rounded-full border-2 border-primary" />;
}

export function RoadmapView() {
  const [nodes, setNodes] = useState<RoadmapNode[]>(NODES);
  const [selectedId, setSelectedId] = useState("js");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<NodeState | "all">("all");
  const [zoom, setZoom] = useState(1);

  const selected = nodes.find((n) => n.id === selectedId) ?? null;
  const done = nodes.filter((n) => n.state === "completed").length;
  const pct = Math.round((done / nodes.length) * 100);

  const visible = useMemo(
    () =>
      nodes.filter(
        (n) => n.name.toLowerCase().includes(q.trim().toLowerCase()) && (filter === "all" || n.state === filter),
      ),
    [nodes, q, filter],
  );

  const complete = (id: string) => {
    setNodes((list) => {
      const next = list.map((n) => (n.id === id ? { ...n, state: "completed" as NodeState } : n));
      // Unlock the first locked topic of the earliest stage that has no available or in progress topics left.
      const open = next.some((n) => n.state === "available" || n.state === "in-progress");
      if (!open) {
        const firstLocked = next.find((n) => n.state === "locked");
        if (firstLocked) return next.map((n) => (n.id === firstLocked.id ? { ...n, state: "available" as NodeState } : n));
      }
      return next;
    });
  };

  const detail = selected ? DETAIL[selected.id] : null;

  return (
    <div className="space-y-4">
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
            {done} of {nodes.length} topics, {pct}%
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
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
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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

              {detail ? (
                <div className="mt-5 space-y-5 text-sm">
                  <section>
                    <h3 className="font-medium">Overview</h3>
                    <p className="mt-1 text-muted-foreground">{detail.overview}</p>
                  </section>
                  <section>
                    <h3 className="font-medium">Learning objectives</h3>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                      {detail.objectives.map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h3 className="font-medium">Prerequisites</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {detail.prerequisites.map((p) => (
                        <Chip key={p} tone="green">
                          <Check className="h-3 w-3" />
                          {p}
                        </Chip>
                      ))}
                    </div>
                  </section>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                    <dt className="text-muted-foreground">Related course</dt>
                    <dd>{detail.course}</dd>
                    <dt className="text-muted-foreground">Exercises</dt>
                    <dd>{detail.exercises}</dd>
                    <dt className="text-muted-foreground">Related project</dt>
                    <dd>{detail.project}</dd>
                  </dl>
                </div>
              ) : (
                <p className="mt-5 text-sm text-muted-foreground">
                  {selected.state === "locked"
                    ? "Finish the earlier topics to unlock this one."
                    : "Details for this topic are coming soon."}
                </p>
              )}

              {selected.state === "completed" ? (
                <p className="mt-6 flex items-center gap-2 text-sm font-medium text-success">
                  <Check className="h-4 w-4" /> Completed
                </p>
              ) : (
                <Button
                  variant="primary"
                  className="mt-6 w-full"
                  disabled={selected.state === "locked"}
                  onClick={() => complete(selected.id)}
                >
                  Mark as completed
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Select a topic to see its details.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
