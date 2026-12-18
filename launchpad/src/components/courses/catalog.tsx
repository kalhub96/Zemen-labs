"use client";

import { useMemo, useState } from "react";
import { Clock, ListChecks, Search, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { COURSES, type Course } from "@/lib/courses";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";

const groups = [
  { key: "track", label: "Track", options: ["Full Stack", "AI and ML", "Cybersecurity"] },
  { key: "difficulty", label: "Difficulty", options: ["Beginner", "Intermediate", "Advanced"] },
  { key: "format", label: "Format", options: ["Video", "Text", "Interactive"] },
  { key: "status", label: "Status", options: ["Not started", "In progress", "Completed"] },
] as const;

type Key = (typeof groups)[number]["key"];

const trackTone: Record<Course["track"], ChipTone> = {
  "Full Stack": "purple",
  "AI and ML": "blue",
  Cybersecurity: "amber",
};

export function Catalog() {
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<Partial<Record<Key, string>>>({});

  const toggle = (key: Key, value: string) =>
    setFilters((f) => ({ ...f, [key]: f[key] === value ? undefined : value }));

  const list = useMemo(
    () =>
      COURSES.filter(
        (c) =>
          c.title.toLowerCase().includes(q.trim().toLowerCase()) &&
          groups.every(({ key }) => !filters[key] || c[key] === filters[key]),
      ),
    [q, filters],
  );

  const active = Object.values(filters).some(Boolean) || q;

  return (
    <div className="space-y-6">
      <div className="rounded-[12px] border bg-card p-4">
        <label className="relative block">
          <span className="sr-only">Search courses</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            placeholder="Search courses"
            className="h-10 w-full rounded-[8px] border bg-background pl-9 pr-3 text-sm"
          />
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g.key} className="flex flex-wrap items-center gap-2">
              <span className="w-20 shrink-0 text-xs text-muted-foreground">{g.label}</span>
              {g.options.map((o) => {
                const on = filters[g.key] === o;
                return (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(g.key, o)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      on
                        ? "border-transparent bg-chip-purple text-chip-purple-fg"
                        : "bg-card text-muted-foreground hover:bg-raised hover:text-foreground",
                    )}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {active ? (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setFilters({});
            }}
            className="mt-3 text-xs font-medium text-primary hover:underline"
          >
            Clear all filters
          </button>
        ) : null}
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {list.length} {list.length === 1 ? "course" : "courses"}
      </p>

      {list.length === 0 ? (
        <div className="rounded-[12px] border bg-card p-10 text-center">
          <p className="font-medium">No courses match these filters</p>
          <p className="mt-1 text-sm text-muted-foreground">Try removing a filter or searching for something else.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => (
            <article key={c.id} className="flex flex-col rounded-[12px] border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone={trackTone[c.track]}>{c.track}</Chip>
                <Chip>{c.difficulty}</Chip>
              </div>
              <h3 className="mt-3 text-base font-semibold">{c.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{c.summary}</p>
              <p className="mt-3 text-xs text-muted-foreground">By {c.author} · {c.format}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{c.hours} hours</span>
                <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{c.lessons} lessons</span>
                <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5" />{c.rating}</span>
              </div>
              <div className="mt-auto pt-4">
                {c.progress > 0 ? (
                  <div className="mb-3 flex items-center gap-3">
                    <Progress value={c.progress} label={`${c.title} progress`} className="flex-1" />
                    <span className="text-xs tabular-nums text-muted-foreground">{c.progress}%</span>
                  </div>
                ) : null}
                <Button
                  href="/learning"
                  variant={c.status === "In progress" ? "primary" : "secondary"}
                  className="w-full"
                >
                  {c.status === "Completed" ? "Review course" : c.status === "In progress" ? "Continue course" : "Start course"}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
