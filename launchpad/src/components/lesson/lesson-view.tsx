"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  Lock,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { highlightJs } from "@/lib/highlight";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

type L = { id: string; title: string; state: "done" | "current" | "todo" | "locked" };

const MODULES: { title: string; lessons: L[] }[] = [
  {
    title: "Getting started",
    lessons: [
      { id: "a1", title: "What is React?", state: "done" },
      { id: "a2", title: "Your first component", state: "done" },
      { id: "a3", title: "Props and children", state: "done" },
    ],
  },
  {
    title: "State and events",
    lessons: [
      { id: "b1", title: "What is state?", state: "done" },
      { id: "b2", title: "Managing state with useState", state: "current" },
      { id: "b3", title: "Handling events", state: "todo" },
      { id: "b4", title: "Updating objects and arrays", state: "todo" },
    ],
  },
  {
    title: "Effects and data",
    lessons: [
      { id: "c1", title: "Side effects with useEffect", state: "locked" },
      { id: "c2", title: "Fetching data", state: "locked" },
    ],
  },
];

const CODE = `import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      Clicked {count} times
    </button>
  );
}`;

const OBJECTIVES = [
  "Explain what state is and why components need it",
  "Declare a state variable with useState",
  "Update state in response to an event",
];

const grid = {
  "true-true": "lg:grid-cols-[260px_minmax(0,1fr)_300px]",
  "true-false": "lg:grid-cols-[260px_minmax(0,1fr)_44px]",
  "false-true": "lg:grid-cols-[44px_minmax(0,1fr)_300px]",
  "false-false": "lg:grid-cols-[44px_minmax(0,1fr)_44px]",
} as const;

const TABS = ["Notes", "Resources", "Discussion"] as const;

export function LessonView() {
  const [left, setLeft] = useState(true);
  const [right, setRight] = useState(true);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Notes");
  const [complete, setComplete] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notes, setNotes] = useState("");

  const all = MODULES.flatMap((m) => m.lessons);
  const doneCount = all.filter((l) => l.state === "done").length + (complete ? 1 : 0);
  const pct = Math.round((doneCount / all.length) * 100);

  return (
    <div className={cn("grid gap-4", grid[`${left}-${right}` as keyof typeof grid])}>
      {/* Curriculum */}
      <aside className="rounded-[12px] border bg-card" aria-label="Curriculum">
        <div className="flex items-center justify-between border-b p-3">
          {left ? <h2 className="px-1 text-sm font-semibold">Curriculum</h2> : null}
          <button
            type="button"
            aria-label={left ? "Collapse curriculum" : "Expand curriculum"}
            onClick={() => setLeft((v) => !v)}
            className="hidden h-8 w-8 place-items-center rounded-[8px] text-muted-foreground hover:bg-raised lg:grid"
          >
            {left ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
        {left ? (
          <div className="space-y-4 p-3">
            {MODULES.map((m) => (
              <section key={m.title}>
                <h3 className="px-1 text-xs font-medium text-muted-foreground">{m.title}</h3>
                <ul className="mt-1 space-y-0.5">
                  {m.lessons.map((l) => {
                    const current = l.state === "current";
                    const done = l.state === "done" || (current && complete);
                    return (
                      <li
                        key={l.id}
                        aria-current={current ? "step" : undefined}
                        className={cn(
                          "flex items-center gap-2 rounded-[8px] px-2 py-2 text-sm",
                          current ? "bg-chip-purple font-medium text-chip-purple-fg" : l.state === "locked" ? "text-muted-foreground" : "",
                        )}
                      >
                        {done ? (
                          <Check className="h-4 w-4 shrink-0 text-success" />
                        ) : l.state === "locked" ? (
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="min-w-0 flex-1">{l.title}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        ) : null}
      </aside>

      {/* Content */}
      <article className="min-w-0 space-y-6 rounded-[12px] border bg-card p-5 sm:p-6">
        <header>
          <p className="text-sm text-muted-foreground">React Fundamentals · State and events</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Managing state with useState</h1>
        </header>

        <div
          className="grid aspect-video place-items-center rounded-[12px] border bg-raised"
          role="img"
          aria-label="Video player placeholder"
        >
          <div className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground">
              <Play className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-medium">Lesson video, 18 minutes</p>
            <p className="text-xs text-muted-foreground">Demo player. Videos are added with the lesson content.</p>
          </div>
        </div>

        <section>
          <h2 className="text-base font-semibold">Learning objectives</h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            {OBJECTIVES.map((o) => (
              <li key={o} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                {o}
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 text-[15px] leading-7">
          <h2 className="text-base font-semibold">Why components need state</h2>
          <p>
            A component is a function that returns what should appear on the screen. When something changes, like a
            click, the component needs to remember a new value and draw itself again. Regular variables do not do
            that. State does.
          </p>
          <p>
            The <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.9em]">useState</code> hook gives
            you two things: the current value and a function that updates it. When you call the function, React
            stores the new value and renders the component again.
          </p>
          <pre
            className="overflow-x-auto rounded-[12px] border bg-raised p-4 font-mono text-[13px] leading-6"
            aria-label="Counter example"
            dangerouslySetInnerHTML={{ __html: highlightJs(CODE) }}
          />
        </section>

        <figure aria-label="How state updates the screen">
          <svg viewBox="0 0 560 90" className="w-full" role="img" aria-label="Click calls setCount, React stores the new value, the component renders again">
            {[
              ["Click", 10],
              ["setCount(count + 1)", 150],
              ["React stores value", 300],
              ["Component renders", 440],
            ].map(([label, x], i) => (
              <g key={label as string}>
                <rect x={x as number} y="22" width={i === 1 ? 130 : 110} height="46" rx="10" className="fill-chip-purple stroke-primary" strokeWidth="1.5" />
                <text x={(x as number) + (i === 1 ? 65 : 55)} y="50" textAnchor="middle" className="fill-chip-purple-fg" fontSize="11" fontWeight="600">
                  {label}
                </text>
                {i < 3 ? (
                  <path d={`M${(x as number) + (i === 1 ? 132 : 112)} 45 h16`} className="stroke-muted-foreground" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />
                ) : null}
              </g>
            ))}
            <defs>
              <marker id="arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0 L8 4 L0 8 z" className="fill-muted-foreground" />
              </marker>
            </defs>
          </svg>
        </figure>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
          <Button disabled>
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <Button href="/exercise">Try the exercise</Button>
            <Button variant={complete ? "secondary" : "primary"} onClick={() => setComplete((v) => !v)}>
              {complete ? (
                <>
                  <Check className="h-4 w-4 text-success" /> Lesson complete
                </>
              ) : (
                "Mark lesson complete"
              )}
            </Button>
            <Button>
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </article>

      {/* Notes, resources, discussion */}
      <aside className="rounded-[12px] border bg-card" aria-label="Lesson tools">
        <div className="flex items-center justify-between border-b p-3">
          <button
            type="button"
            aria-label={right ? "Collapse panel" : "Expand panel"}
            onClick={() => setRight((v) => !v)}
            className="hidden h-8 w-8 place-items-center rounded-[8px] text-muted-foreground hover:bg-raised lg:grid"
          >
            {right ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          {right ? (
            <button
              type="button"
              aria-pressed={saved}
              onClick={() => setSaved((v) => !v)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 text-xs font-medium hover:bg-raised",
                saved && "bg-chip-purple text-chip-purple-fg",
              )}
            >
              <Bookmark className="h-3.5 w-3.5" />
              {saved ? "Saved" : "Save lesson"}
            </button>
          ) : null}
        </div>
        {right ? (
          <div className="space-y-5 p-4">
            <section>
              <div className="flex items-baseline justify-between text-sm">
                <h2 className="font-medium">Course progress</h2>
                <span className="tabular-nums text-muted-foreground">
                  {doneCount} of {all.length} lessons
                </span>
              </div>
              <Progress value={pct} label="Course progress" className="mt-2" />
            </section>

            <div role="tablist" aria-label="Lesson tools" className="flex gap-1 rounded-[8px] bg-raised p-1">
              {TABS.map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "flex-1 rounded-[6px] px-2 py-1.5 text-xs font-medium transition-colors",
                    tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <div role="tabpanel">
              {tab === "Notes" ? (
                <label className="block">
                  <span className="sr-only">Your notes</span>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Write notes for this lesson"
                    rows={8}
                    className="w-full resize-y rounded-[8px] border bg-background p-3 text-sm"
                  />
                  <span className="mt-1 block text-xs text-muted-foreground">Notes stay on this page for now.</span>
                </label>
              ) : null}
              {tab === "Resources" ? (
                <ul className="space-y-2 text-sm">
                  <li>
                    <a
                      href="https://react.dev/reference/react/useState"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-[8px] border p-3 hover:bg-raised"
                    >
                      React docs: useState
                      <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </a>
                  </li>
                  <li>
                    <Link href="/exercise" className="flex items-center justify-between gap-2 rounded-[8px] border p-3 hover:bg-raised">
                      Practice exercise
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                </ul>
              ) : null}
              {tab === "Discussion" ? (
                <ul className="space-y-3 text-sm">
                  {[
                    ["Hana T.", "Why does the count not change if I write count = count + 1?"],
                    ["Samuel B.", "Because React only re-renders when you call the setter. Use setCount."],
                  ].map(([who, text]) => (
                    <li key={who} className="rounded-[8px] border p-3">
                      <p className="text-xs font-medium">{who}</p>
                      <p className="mt-1 text-muted-foreground">{text}</p>
                    </li>
                  ))}
                  <li className="text-xs text-muted-foreground">Sample comments. Posting comes with the backend.</li>
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
