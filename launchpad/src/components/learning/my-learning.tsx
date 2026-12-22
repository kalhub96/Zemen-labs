"use client";

import { useState } from "react";
import { Clock, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CourseItem, EnrollmentItem, Page } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { SkeletonGrid } from "@/components/ui/skeleton";

const TABS = ["Active", "Completed"] as const;
type Tab = (typeof TABS)[number];

function Row({ e }: { e: EnrollmentItem }) {
  const c = e.course;
  const done = e.completedAt !== null;
  return (
    <li className="flex flex-col gap-4 rounded-[12px] border bg-card p-5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="purple">{c.track}</Chip>
          <Chip>{c.difficulty}</Chip>
        </div>
        <h3 className="mt-2 font-semibold">{c.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{c.hours} hours</span>
          <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{e.completed.length} of {c.lessons} lessons</span>
        </p>
        <div className="mt-3 flex items-center gap-3">
          <Progress value={e.progress} label={`${c.title} progress`} className="flex-1" />
          <span className="text-xs tabular-nums text-muted-foreground">{e.progress}%</span>
        </div>
      </div>
      <Button href={`/learning/${e.courseId}`} variant={done ? "secondary" : "primary"}>
        {done ? "Review course" : "Continue course"}
      </Button>
    </li>
  );
}

export function MyLearning() {
  const [tab, setTab] = useState<Tab>("Active");
  const mine = useResource<{ items: EnrollmentItem[] }>("/enrollments/mine");
  const all = useResource<Page<CourseItem>>("/courses?limit=100");

  if (mine.error) {
    return (
      <div role="alert" className="rounded-[12px] border bg-card p-8 text-center">
        <p className="font-medium">Could not load your courses</p>
        <p className="mt-1 text-sm text-muted-foreground">{mine.error}</p>
        <Button className="mt-4" onClick={mine.reload}>Try again</Button>
      </div>
    );
  }
  if (!mine.data) return <SkeletonGrid label="Loading your courses" count={3} />;

  const items = mine.data.items;
  const active = items.filter((e) => !e.completedAt);
  const completed = items.filter((e) => e.completedAt);
  const enrolledIds = new Set(items.map((e) => e.courseId));
  const next = (all.data?.items ?? []).filter((c) => !enrolledIds.has(c.id)).slice(0, 3);
  const list = tab === "Active" ? active : completed;

  return (
    <div className="space-y-8">
      <section aria-label="My courses">
        <div role="tablist" aria-label="Course status" className="flex gap-1 border-b">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              id={`tab-${t}`}
              aria-selected={tab === t}
              aria-controls="learning-panel"
              onClick={() => setTab(t)}
              className={cn(
                "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t}
              <span className="ml-2 rounded-full bg-chip-neutral px-2 py-0.5 text-xs text-chip-neutral-fg">
                {t === "Active" ? active.length : completed.length}
              </span>
            </button>
          ))}
        </div>

        <div id="learning-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-4">
          {list.length === 0 ? (
            <div className="rounded-[12px] border bg-card p-10 text-center">
              <p className="font-medium">{tab === "Active" ? "No courses in progress" : "No completed courses yet"}</p>
              <p className="mt-1 text-sm text-muted-foreground">Pick a course to get started.</p>
              <Button href="/courses" variant="primary" className="mt-4">Explore courses</Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {list.map((e) => (
                <Row key={e.courseId} e={e} />
              ))}
            </ul>
          )}
        </div>
      </section>

      {next.length > 0 ? (
        <section aria-labelledby="next-h">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="next-h" className="text-base font-semibold">Start something new</h2>
            <Button href="/courses" variant="ghost">View all courses</Button>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
            {next.map((c) => (
              <li key={c.id} className="flex flex-col rounded-[12px] border bg-card p-5">
                <Chip tone="blue" className="self-start">{c.track}</Chip>
                <h3 className="mt-3 font-semibold">{c.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{c.summary}</p>
                <p className="mt-3 text-xs text-muted-foreground">{c.hours} hours · {c.lessons} lessons</p>
                <Button href="/courses" className="mt-4 w-full">Find in catalog</Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
