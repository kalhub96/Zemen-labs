"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { EnrollmentItem, LessonView } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { readError } from "@/components/admin/admin-ui";
import { LessonBody } from "@/components/lesson/lesson-body";
import { useStats } from "./stats-provider";
import { SkeletonPage } from "@/components/ui/skeleton";

export function LessonReader({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const router = useRouter();
  const { reload: reloadStats } = useStats();
  const lesson = useResource<LessonView>(`/courses/${courseId}/lessons/${lessonId}`);
  const mine = useResource<EnrollmentItem>(`/enrollments/${courseId}`);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [override, setOverride] = useState<boolean | null>(null);
  const finished = override ?? (mine.data ? mine.data.completed.includes(lessonId) : null);

  if (lesson.error) {
    return (
      <div className="rounded-[12px] border bg-card p-10 text-center">
        <p className="font-medium">This lesson is not available</p>
        <p className="mt-1 text-sm text-muted-foreground">Enroll in the course first.</p>
        <Button href={`/learning/${courseId}`} className="mt-4">Back to course</Button>
      </div>
    );
  }
  const l = lesson.data;
  if (!l || finished === null) return <SkeletonPage label="Loading lesson" />;

  const mark = async () => {
    setBusy(true);
    setProblem("");
    try {
      await api(`/enrollments/${courseId}/lessons/${lessonId}`, { method: finished ? "DELETE" : "POST" });
      setOverride(!finished);
      reloadStats();
      if (!finished) router.push(l.nextId ? `/learning/${courseId}/lessons/${l.nextId}` : `/learning/${courseId}`);
    } catch (err) {
      setProblem(readError(err).general);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Button href={`/learning/${courseId}`} variant="ghost"><ArrowLeft className="h-4 w-4" />{l.course.title}</Button>
      <header>
        <p className="text-sm text-muted-foreground">Lesson {l.position} of {l.total} · {l.minutes} minutes</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{l.title}</h1>
      </header>
      <div className="rounded-[12px] border bg-card p-6 [&>*:first-child]:mt-0">
        {l.body ? <LessonBody text={l.body} /> : <span className="text-muted-foreground">The mentor has not written this lesson yet.</span>}
      </div>
      {problem ? <p role="alert" className="text-sm text-error">{problem}</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {l.prevId ? <Button href={`/learning/${courseId}/lessons/${l.prevId}`}><ArrowLeft className="h-4 w-4" />Previous</Button> : <span />}
        <div className="flex items-center gap-2">
          <Button variant={finished ? "secondary" : "primary"} onClick={mark} disabled={busy}>
            <Check className="h-4 w-4" />
            {finished ? "Completed, undo" : l.nextId ? "Mark complete and continue" : "Mark complete"}
          </Button>
          {l.nextId && finished ? <Button href={`/learning/${courseId}/lessons/${l.nextId}`}>Next<ArrowRight className="h-4 w-4" /></Button> : null}
        </div>
      </div>
    </article>
  );
}
