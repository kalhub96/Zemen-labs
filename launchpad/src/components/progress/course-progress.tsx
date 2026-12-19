"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Clock, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import type { EnrollmentItem } from "@/lib/content";
import { cn } from "@/lib/utils";
import { useResource } from "@/lib/use-resource";
import { readError } from "@/components/admin/admin-ui";
import { useStats } from "./stats-provider";

export function CourseProgress({ courseId }: { courseId: string }) {
  const { data, error, reload } = useResource<{ items: EnrollmentItem[] }>("/enrollments/mine");
  if (error) return <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">{error}</p>;
  if (!data) return <p role="status" className="text-sm text-muted-foreground">Loading course</p>;
  const item = data.items.find((i) => i.courseId === courseId);
  if (!item) {
    return (
      <div className="rounded-[12px] border bg-card p-10 text-center">
        <p className="font-medium">You are not enrolled in this course</p>
        <p className="mt-1 text-sm text-muted-foreground">Find it in the catalog and press Start course.</p>
        <Button href="/courses" variant="primary" className="mt-4">Explore courses</Button>
      </div>
    );
  }
  return <Body key={item.courseId} item={item} onChange={reload} />;
}

function Body({ item, onChange }: { item: EnrollmentItem; onChange: () => void }) {
  const router = useRouter();
  const { reload: reloadStats } = useStats();
  const [current, setCurrent] = useState(item);
  const [busy, setBusy] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const c = current.course;
  const done = new Set(current.completed);

  const toggle = async (n: number) => {
    setBusy(n);
    setProblem("");
    try {
      const next = await api<EnrollmentItem>(`/enrollments/${current.courseId}/lessons/${n}`, { method: done.has(n) ? "DELETE" : "POST" });
      setCurrent(next);
      reloadStats();
      onChange();
    } catch (err) {
      setProblem(readError(err).general);
    } finally {
      setBusy(null);
    }
  };

  const leave = async () => {
    if (!window.confirm("Leave this course? Your progress will be removed.")) return;
    try {
      await api(`/enrollments/${current.courseId}`, { method: "DELETE" });
      reloadStats();
      router.push("/learning");
    } catch (err) {
      setProblem(readError(err).general);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Button href="/learning" variant="ghost"><ArrowLeft className="h-4 w-4" />My learning</Button>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip tone="purple">{c.track}</Chip>
          <Chip>{c.difficulty}</Chip>
          {current.completedAt ? <Chip tone="green">Completed</Chip> : null}
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{c.title}</h1>
        <p className="mt-1 text-muted-foreground">{c.summary}</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{c.hours} hours</span>
          <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{current.completed.length} of {c.lessons} lessons done</span>
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Progress value={current.progress} label={`${c.title} progress`} className="flex-1" />
          <span className="text-sm font-medium tabular-nums">{current.progress}%</span>
        </div>
      </div>

      {problem ? <p role="alert" className="text-sm text-error">{problem}</p> : null}

      <section aria-labelledby="lessons-h" className="rounded-[12px] border bg-card p-5">
        <h2 id="lessons-h" className="text-base font-semibold">Lessons</h2>
        <p className="mt-1 text-sm text-muted-foreground">Mark each lesson done when you finish it.</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {Array.from({ length: c.lessons }, (_, i) => i + 1).map((n) => {
            const on = done.has(n);
            return (
              <li key={n}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  disabled={busy === n}
                  onClick={() => toggle(n)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[8px] border px-3 py-2.5 text-left text-sm transition-colors disabled:opacity-60",
                    on ? "border-transparent bg-chip-green text-chip-green-fg" : "bg-card hover:bg-raised",
                  )}
                >
                  <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", on && "border-transparent bg-primary text-primary-foreground")}>
                    {on ? <Check className="h-3 w-3" aria-hidden /> : null}
                  </span>
                  Lesson {n}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <Button onClick={leave}>Leave course</Button>
    </div>
  );
}
