"use client";

import { useMemo, useState } from "react";
import { Clock, ListChecks, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { DIFFICULTIES, FORMATS, TRACKS, type CourseItem, type EnrollmentItem, type Page } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { useStats } from "@/components/progress/stats-provider";
import { SkeletonGrid } from "@/components/ui/skeleton";

const groups = [
  { key: "track", label: "Track", options: TRACKS },
  { key: "difficulty", label: "Difficulty", options: DIFFICULTIES },
  { key: "format", label: "Format", options: FORMATS },
] as const;

type Key = (typeof groups)[number]["key"];

const trackTone: Record<CourseItem["track"], ChipTone> = {
  "Full Stack": "purple",
  "AI and ML": "blue",
  Cybersecurity: "amber",
};

export function Catalog() {
  const { data, error, loading, reload } = useResource<Page<CourseItem>>("/courses?limit=100");
  const router = useRouter();
  const mine = useResource<{ items: EnrollmentItem[] }>("/enrollments/mine");
  const { reload: reloadStats } = useStats();
  const [starting, setStarting] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const enrolled = useMemo(() => new Map((mine.data?.items ?? []).map((e) => [e.courseId, e])), [mine.data]);

  const start = async (id: string) => {
    setStarting(id);
    setProblem("");
    try {
      await api("/enrollments", { body: { courseId: id } });
      reloadStats();
      router.push(`/learning/${id}`);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "Could not start this course");
      setStarting(null);
    }
  };
  const COURSES = useMemo(() => data?.items ?? [], [data]);
  const initialQ = useSearchParams().get("q") ?? "";
  const [q, setQ] = useState(initialQ);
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
    [COURSES, q, filters],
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
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
        {loading && !data ? "Loading courses" : `${list.length} ${list.length === 1 ? "course" : "courses"}`}
      </p>

      {problem ? <p role="alert" className="text-sm text-error">{problem}</p> : null}

      {error ? (
        <div role="alert" className="rounded-[12px] border bg-card p-8 text-center">
          <p className="font-medium">Could not load courses</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <Button className="mt-4" onClick={reload}>Try again</Button>
        </div>
      ) : data && list.length === 0 ? (
        <div className="rounded-[12px] border bg-card p-10 text-center">
          <p className="font-medium">No courses match these filters</p>
          <p className="mt-1 text-sm text-muted-foreground">Try removing a filter or searching for something else.</p>
        </div>
      ) : !data ? (
        <SkeletonGrid label="Loading courses" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
              </div>
              <div className="mt-auto pt-4">
                {enrolled.get(c.id) ? (
                  <>
                    <div className="mb-3 flex items-center gap-3">
                      <Progress value={enrolled.get(c.id)!.progress} label={`${c.title} progress`} className="flex-1" />
                      <span className="text-xs tabular-nums text-muted-foreground">{enrolled.get(c.id)!.progress}%</span>
                    </div>
                    <Button href={`/learning/${c.id}`} variant="secondary" className="w-full">
                      {enrolled.get(c.id)!.completedAt ? "Review course" : "Continue course"}
                    </Button>
                  </>
                ) : (
                  <Button variant="secondary" className="w-full" disabled={starting === c.id} onClick={() => start(c.id)}>
                    {starting === c.id ? "Starting" : "Start course"}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
