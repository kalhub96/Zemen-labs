"use client";

import { Award, Flame, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { YearHeatmap } from "@/components/profile/year-heatmap";
import { WeeklyGoal } from "@/components/profile/weekly-goal";
import { CertificateActions } from "@/components/certificates/certificate-actions";
import { useUser } from "@/components/auth/user-provider";
import { UserInitials, UserName } from "@/components/auth/user-text";
import { useStats } from "@/components/progress/stats-provider";
import { today, yearOf } from "@/lib/activity";
import { issuedOn } from "@/lib/certificates";
import type { CertificateItem, RoadmapSummary } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { SkeletonPage } from "@/components/ui/skeleton";

const card = "rounded-[12px] border bg-card p-5";

export function ProfileView() {
  const { user, tenantName } = useUser();
  const { stats } = useStats();
  const certs = useResource<{ items: CertificateItem[] }>("/certificates/mine");
  const maps = useResource<{ items: RoadmapSummary[] }>("/roadmaps");

  if (!stats) return <SkeletonPage label="Loading your profile" />;

  const end = today();
  const data = yearOf(end, stats.days);
  const active = data.filter((d) => d.count > 0).length;
  const week = Math.round(stats.week.reduce((s, d) => s + d.hours, 0) * 10) / 10;
  const stageDone = Math.max(0, ...(maps.data?.items ?? []).map((r) => r.stagesCompleted));

  const tiles = [
    [String(stats.hours), "Learning hours"],
    [String(stats.coursesCompleted), "Completed courses"],
    [String(stats.projectsApproved), "Approved projects"],
    [String(stats.streak), "Day streak"],
  ];

  const achievements: { title: string; note: string; progress: number; icon: typeof Award; tone: ChipTone }[] = [
    { title: "First lesson", note: stats.lessonsCompleted > 0 ? "Earned" : "Finish a lesson", progress: stats.lessonsCompleted > 0 ? 100 : 0, icon: Award, tone: "purple" },
    { title: "First course", note: stats.coursesCompleted > 0 ? "Earned" : "Finish a course", progress: stats.coursesCompleted > 0 ? 100 : 0, icon: Trophy, tone: "green" },
    { title: "Seven day streak", note: stats.bestStreak >= 7 ? "Earned" : `${Math.min(stats.bestStreak, 7)} of 7 days`, progress: Math.min(100, Math.round((stats.bestStreak / 7) * 100)), icon: Flame, tone: "amber" },
    { title: "First approved project", note: stats.projectsApproved > 0 ? "Earned" : "Submit a project", progress: stats.projectsApproved > 0 ? 100 : 0, icon: Trophy, tone: "blue" },
    { title: "Roadmap stage", note: stageDone > 0 ? "Earned" : "Complete a stage", progress: stageDone > 0 ? 100 : 0, icon: Trophy, tone: "purple" },
  ];

  return (
    <div className="space-y-6">
      <section className={card + " flex flex-col gap-5 sm:flex-row sm:items-center"}>
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-chip-purple text-2xl font-semibold text-chip-purple-fg" aria-hidden="true">
          <UserInitials />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold"><UserName /></h2>
          <p className="mt-1 text-sm text-muted-foreground">{user.roleLabel} at {tenantName}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {stats.tracks.length ? stats.tracks.map((t) => <Chip key={t} tone="purple">{t}</Chip>) : <span className="text-sm text-muted-foreground">Start a course to add a track.</span>}
          </div>
        </div>
        <Chip tone="amber">
          <Flame className="h-3.5 w-3.5" />
          {stats.streak} day streak
        </Chip>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([v, l]) => (
          <div key={l} className="rounded-[12px] border bg-card p-4">
            <p className="text-3xl font-semibold tabular-nums">{v}</p>
            <p className="mt-1 text-sm text-muted-foreground">{l}</p>
          </div>
        ))}
      </div>

      <YearHeatmap data={data} endDate={end} active={active} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WeeklyGoal doneHours={week} goal={user.prefs.weeklyGoal} />
        <section className={card} aria-labelledby="ach-h">
          <h2 id="ach-h" className="text-base font-semibold">Achievements</h2>
          <ul className="mt-3 space-y-4">
            {achievements.map(({ title, note, progress, icon: Icon, tone }) => (
              <li key={title} className="flex items-center gap-3">
                <Chip tone={tone} className="h-9 w-9 shrink-0 justify-center rounded-[8px] p-0">
                  <Icon className="h-4 w-4" />
                </Chip>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{title}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Progress value={progress} label={`${title} progress`} className="h-1.5 flex-1" />
                    <span className="text-xs text-muted-foreground">{note}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={card} aria-labelledby="cert-h">
        <h2 id="cert-h" className="text-base font-semibold">Certificates</h2>
        {certs.data && certs.data.items.length === 0 ? (
          <div className="mt-3 text-sm text-muted-foreground">
            <p>No certificates yet. Finish a course to earn one.</p>
            <Button href="/courses" className="mt-3">Explore courses</Button>
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            {certs.data?.items.map((c) => (
              <li key={c.id} className="rounded-[12px] border p-4">
                <p className="font-medium">{c.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Issued {issuedOn(c.issuedAt)}</p>
                {c.skills.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {c.skills.map((s) => (
                      <Chip key={s}>{s}</Chip>
                    ))}
                  </div>
                ) : null}
                <div className="mt-4">
                  <CertificateActions cert={c} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
