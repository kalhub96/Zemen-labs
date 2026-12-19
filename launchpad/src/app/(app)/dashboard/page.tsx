import { FEATURES } from "@/lib/features";
import { Award, CalendarDays, Code2, Flame, Lightbulb, Play, Sparkles, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { StatTiles } from "@/components/dashboard/stat-tiles";
import { WeeklyActivity } from "@/components/dashboard/weekly-activity";
import { UserFirstName } from "@/components/auth/user-text";

export const metadata = { title: "Dashboard | Zemen Labs" };

const roadmaps = [
  { name: "Full Stack Development", progress: 38, next: "React" },
  { name: "Cybersecurity", progress: 12, next: "Linux basics" },
];

const nextSteps = [
  { kind: "Lesson", title: "Managing state with useState", meta: "React Fundamentals · 18 min", icon: Play },
  { kind: "Project", title: "Task Management Application", meta: "Full Stack · 15 hours", icon: Code2 },
  { kind: "Skill", title: "Async JavaScript and promises", meta: "JavaScript · Intermediate", icon: Lightbulb },
];

const achievements = [
  { title: "Seven-day streak", note: "Earned 5 days ago", icon: Flame, tone: "amber" as const },
  { title: "First course", note: "JavaScript Essentials", icon: Award, tone: "purple" as const },
  { title: "Roadmap milestone", note: "Beginner stage, 3 of 4 topics", icon: Trophy, tone: "green" as const },
];

const card = "rounded-[12px] border bg-card p-5";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, <UserFirstName /></h1>
        <p className="mt-1 text-muted-foreground">
          Continue building your skills and making progress toward your goals.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className={card} aria-labelledby="continue-h">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="purple">In progress</Chip>
              <Chip tone="neutral">Full Stack Development</Chip>
            </div>
            <h2 id="continue-h" className="mt-3 text-xl font-semibold">
              Continue learning
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              React Fundamentals · Lesson: Managing state with useState
            </p>
            <div className="mt-5 flex items-center gap-4">
              <Progress value={64} label="React Fundamentals progress" className="flex-1" />
              <span className="text-sm font-medium tabular-nums">64%</span>
            </div>
            <div className="mt-5">
              <Button variant="primary" href="/lesson">
                <Play className="h-4 w-4" />
                Resume learning
              </Button>
            </div>
          </section>

          <StatTiles />
          <WeeklyActivity />
        </div>

        <div className="space-y-6">
          <section className={card} aria-labelledby="roadmaps-h">
            <h2 id="roadmaps-h" className="text-base font-semibold">
              Active roadmaps
            </h2>
            <ul className="mt-4 space-y-5">
              {roadmaps.map((r) => (
                <li key={r.name}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{r.name}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">{r.progress}%</span>
                  </div>
                  <Progress value={r.progress} label={`${r.name} progress`} className="mt-2" />
                  <p className="mt-2 text-xs text-muted-foreground">Next topic: {r.next}</p>
                </li>
              ))}
            </ul>
            <Button href="/roadmaps" variant="secondary" className="mt-5 w-full">
              View roadmaps
            </Button>
          </section>

          <section className={card} aria-labelledby="next-h">
            <h2 id="next-h" className="text-base font-semibold">
              Recommended next steps
            </h2>
            <ul className="mt-3 divide-y">
              {nextSteps.map(({ kind, title, meta, icon: Icon }) => (
                <li key={title} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-chip-blue text-chip-blue-fg">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{kind}</p>
                    <p className="truncate text-sm font-medium">{title}</p>
                    <p className="truncate text-xs text-muted-foreground">{meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className={card} aria-labelledby="ach-h">
            <h2 id="ach-h" className="text-base font-semibold">
              Recent achievements
            </h2>
            <ul className="mt-3 space-y-3">
              {achievements.map(({ title, note, icon: Icon, tone }) => (
                <li key={title} className="flex items-center gap-3">
                  <Chip tone={tone} className="h-9 w-9 justify-center rounded-[8px] p-0">
                    <Icon className="h-4 w-4" />
                  </Chip>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{title}</p>
                    <p className="truncate text-xs text-muted-foreground">{note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {FEATURES.club ? (
            <section className={card} aria-labelledby="event-h">
              <div className="flex items-center gap-2 text-muted-foreground">
                <CalendarDays className="h-4 w-4" />
                <h2 id="event-h" className="text-sm font-medium">
                  Next club event
                </h2>
              </div>
              <p className="mt-2 text-base font-semibold">Git and GitHub for teams</p>
              <p className="mt-1 text-sm text-muted-foreground">Saturday workshop · 9:00 AM</p>
              <Button href="/club" variant="secondary" className="mt-4 w-full">
                <Sparkles className="h-4 w-4" />
                RSVP in the club page
              </Button>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
