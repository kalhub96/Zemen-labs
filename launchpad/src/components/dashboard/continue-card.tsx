"use client";

import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import type { EnrollmentItem } from "@/lib/content";
import { useResource } from "@/lib/use-resource";

const card = "rounded-[12px] border bg-card p-5";

export function ContinueCard() {
  const { data, error } = useResource<{ items: EnrollmentItem[] }>("/enrollments/mine");
  if (!data && !error) return <section className={card} aria-busy="true"><p role="status" className="text-sm text-muted-foreground">Loading</p></section>;
  const current = data?.items.find((e) => !e.completedAt);

  if (!current) {
    return (
      <section className={card} aria-labelledby="continue-h">
        <h2 id="continue-h" className="text-xl font-semibold">Start learning</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error ? "We could not load your courses." : data && data.items.length > 0 ? "You finished every course you started. Pick the next one." : "You have not started a course yet. Pick one to begin."}
        </p>
        <div className="mt-5">
          <Button variant="primary" href="/courses">Explore courses</Button>
        </div>
      </section>
    );
  }

  return (
    <section className={card} aria-labelledby="continue-h">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone="purple">In progress</Chip>
        <Chip tone="neutral">{current.course.track}</Chip>
      </div>
      <h2 id="continue-h" className="mt-3 text-xl font-semibold">Continue learning</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {current.course.title}{current.nextLesson ? ` · Lesson ${current.nextLesson.position} of ${current.course.lessons}` : ""}
      </p>
      <div className="mt-5 flex items-center gap-4">
        <Progress value={current.progress} label={`${current.course.title} progress`} className="flex-1" />
        <span className="text-sm font-medium tabular-nums">{current.progress}%</span>
      </div>
      <div className="mt-5">
        <Button variant="primary" href={current.nextLesson ? `/learning/${current.courseId}/lessons/${current.nextLesson.id}` : `/learning/${current.courseId}`}>
          <Play className="h-4 w-4" />
          Resume learning
        </Button>
      </div>
    </section>
  );
}
