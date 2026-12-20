"use client";

import { Award, Code2, Flame, Megaphone, Pin, Play, Route, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { useStats } from "@/components/progress/stats-provider";
import { eventFull, type AnnouncementItem, type EnrollmentItem, type Page, type RoadmapSummary, type SubmissionItem } from "@/lib/content";
import { useResource } from "@/lib/use-resource";

const card = "rounded-[12px] border bg-card p-5";
const empty = "mt-3 text-sm text-muted-foreground";

export function SideCards() {
  const { stats } = useStats();
  const maps = useResource<{ items: RoadmapSummary[] }>("/roadmaps");
  const mine = useResource<{ items: EnrollmentItem[] }>("/enrollments/mine");
  const subs = useResource<{ items: SubmissionItem[] }>("/submissions/mine");
  const news = useResource<Page<AnnouncementItem>>("/announcements?limit=3");

  const started = (maps.data?.items ?? []).filter((r) => r.done > 0 || r.progress > 0);
  const roadmaps = started.length ? started : (maps.data?.items ?? []).slice(0, 1);

  const steps: { kind: string; title: string; meta: string; icon: typeof Play }[] = [];
  const current = mine.data?.items.find((e) => !e.completedAt && e.nextLesson);
  if (current?.nextLesson) steps.push({ kind: "Lesson", title: current.nextLesson.title, meta: `${current.course.title} · lesson ${current.nextLesson.position}`, icon: Play });
  const nextTopic = (maps.data?.items ?? []).find((r) => r.next)?.next;
  if (nextTopic) steps.push({ kind: "Roadmap topic", title: nextTopic.name, meta: nextTopic.courseId ? "Course available" : "Coming soon", icon: Route });
  if (subs.data && !subs.data.items.some((s) => s.projectKey === "task-manager")) steps.push({ kind: "Project", title: "Task Management Application", meta: "Full Stack · 15 hours", icon: Code2 });

  const ach: { title: string; note: string; icon: typeof Award; tone: ChipTone }[] = [];
  if (stats) {
    if (stats.lessonsCompleted > 0) ach.push({ title: "First lesson", note: `${stats.lessonsCompleted} lessons completed`, icon: Award, tone: "purple" });
    if (stats.coursesCompleted > 0) ach.push({ title: "First course", note: `${stats.coursesCompleted} completed`, icon: Trophy, tone: "green" });
    if (stats.bestStreak >= 7) ach.push({ title: "Seven day streak", note: `Best streak ${stats.bestStreak} days`, icon: Flame, tone: "amber" });
    if (stats.projectsApproved > 0) ach.push({ title: "Approved project", note: `${stats.projectsApproved} approved`, icon: Trophy, tone: "blue" });
  }

  return (
    <>
      {news.data && news.data.items.length > 0 ? (
        <section className={card} aria-labelledby="news-h">
          <h2 id="news-h" className="flex items-center gap-2 text-base font-semibold"><Megaphone className="h-4 w-4" />Announcements</h2>
          <ul className="mt-3 space-y-4">
            {news.data.items.map((a) => (
              <li key={a.id}>
                <p className="flex items-center gap-2 text-sm font-medium">{a.title}{a.pinned ? <Chip tone="purple"><Pin className="h-3 w-3" />Pinned</Chip> : null}</p>
                <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">{eventFull(a.createdAt)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={card} aria-labelledby="roadmaps-h">
        <h2 id="roadmaps-h" className="text-base font-semibold">Active roadmaps</h2>
        {roadmaps.length === 0 ? (
          <p className={empty}>No roadmaps yet.</p>
        ) : (
          <ul className="mt-4 space-y-5">
            {roadmaps.map((r) => (
              <li key={r.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">{r.title}</span>
                  <span className="text-sm tabular-nums text-muted-foreground">{r.progress}%</span>
                </div>
                <Progress value={r.progress} label={`${r.title} progress`} className="mt-2" />
                <p className="mt-2 text-xs text-muted-foreground">{r.next ? `Next topic: ${r.next.name}` : "All topics done"}</p>
              </li>
            ))}
          </ul>
        )}
        <Button href="/roadmaps" variant="secondary" className="mt-5 w-full">View roadmaps</Button>
      </section>

      <section className={card} aria-labelledby="next-h">
        <h2 id="next-h" className="text-base font-semibold">Recommended next steps</h2>
        {steps.length === 0 ? (
          <p className={empty}>Nothing yet. Start a course to get suggestions.</p>
        ) : (
          <ul className="mt-3 divide-y">
            {steps.map(({ kind, title, meta, icon: Icon }) => (
              <li key={kind + title} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-chip-blue text-chip-blue-fg"><Icon className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{kind}</p>
                  <p className="truncate text-sm font-medium">{title}</p>
                  <p className="truncate text-xs text-muted-foreground">{meta}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card} aria-labelledby="ach-h">
        <h2 id="ach-h" className="text-base font-semibold">Recent achievements</h2>
        {ach.length === 0 ? (
          <p className={empty}>Finish your first lesson to earn one.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {ach.map(({ title, note, icon: Icon, tone }) => (
              <li key={title} className="flex items-center gap-3">
                <Chip tone={tone} className="h-9 w-9 justify-center rounded-[8px] p-0"><Icon className="h-4 w-4" /></Chip>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{title}</p>
                  <p className="truncate text-xs text-muted-foreground">{note}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
