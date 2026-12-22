"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Clock, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import type { EnrollmentDetail } from "@/lib/content";
import { cn } from "@/lib/utils";
import { useResource } from "@/lib/use-resource";
import { readError } from "@/components/admin/admin-ui";
import { useStats } from "./stats-provider";
import { SkeletonPage } from "@/components/ui/skeleton";

export function CourseProgress({ courseId }: { courseId: string }) {
  const { data, error } = useResource<EnrollmentDetail>(`/enrollments/${courseId}`);
  if (error) {
    return (
      <div className="rounded-[12px] border bg-card p-10 text-center">
        <p className="font-medium">You are not enrolled in this course</p>
        <p className="mt-1 text-sm text-muted-foreground">Find it in the catalog and press Start course.</p>
        <Button href="/courses" variant="primary" className="mt-4">Explore courses</Button>
      </div>
    );
  }
  if (!data) return <SkeletonPage label="Loading course" />;
  return <Body key={data.courseId} item={data} />;
}

function Body({ item }: { item: EnrollmentDetail }) {
  const router = useRouter();
  const { reload: reloadStats } = useStats();
  const [problem, setProblem] = useState("");
  const c = item.course;

  const leave = async () => {
    if (!window.confirm("Leave this course? Your progress is kept. If you join again, you continue where you stopped.")) return;
    try {
      await api(`/enrollments/${item.courseId}`, { method: "DELETE" });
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
          {item.completedAt ? <Chip tone="green">Completed</Chip> : null}
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{c.title}</h1>
        <p className="mt-1 text-muted-foreground">{c.summary}</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{c.hours} hours</span>
          <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{item.completed.length} of {c.lessons} lessons done</span>
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Progress value={item.progress} label={`${c.title} progress`} className="flex-1" />
          <span className="text-sm font-medium tabular-nums">{item.progress}%</span>
        </div>
        {item.nextLesson ? (
          <Button href={`/learning/${item.courseId}/lessons/${item.nextLesson.id}`} variant="primary" className="mt-4">
            {item.completed.length ? "Continue" : "Start"} lesson {item.nextLesson.position}
          </Button>
        ) : null}
      </div>

      {problem ? <p role="alert" className="text-sm text-error">{problem}</p> : null}

      <section aria-labelledby="lessons-h" className="rounded-[12px] border bg-card p-5">
        <h2 id="lessons-h" className="text-base font-semibold">Lessons</h2>
        {item.lessons.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">This course has no lessons yet. An admin needs to add them under Admin, Courses, Lessons.</p> : null}
        <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {item.lessons.map((l, i) => (
            <li key={l.id} className="min-w-0">
              <Link
                href={`/learning/${item.courseId}/lessons/${l.id}`}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[8px] border px-3 py-2.5 text-left text-sm transition-colors",
                  l.done ? "border-transparent bg-chip-green text-chip-green-fg" : "bg-card hover:bg-raised",
                )}
              >
                <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", l.done && "border-transparent bg-primary text-primary-foreground")}>
                  {l.done ? <Check className="h-3 w-3" aria-hidden /> : null}
                </span>
                <span className="min-w-0 flex-1 truncate">{i + 1}. {l.title}</span>
                <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">{l.minutes} min</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <Button onClick={leave}>Leave course</Button>
    </div>
  );
}
