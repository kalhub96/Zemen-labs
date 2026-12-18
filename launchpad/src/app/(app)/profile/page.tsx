import { Award, Download, Flame, Share2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { YearHeatmap } from "@/components/profile/year-heatmap";
import { WeeklyGoal } from "@/components/profile/weekly-goal";
import { sampleYear } from "@/lib/activity";
import { user } from "@/components/app-shell/nav";
import { UserInitials, UserName } from "@/components/auth/user-text";

export const metadata = { title: "Profile | Zemen Labs" };

const END = "2026-12-14";

const stats = [
  ["86", "Learning hours"],
  ["5", "Completed courses"],
  ["3", "Shipped projects"],
  ["12", "Day streak"],
];

const achievements = [
  { title: "First lesson", note: "Earned", progress: 100, icon: Award, tone: "purple" as const },
  { title: "First course", note: "Earned", progress: 100, icon: Trophy, tone: "green" as const },
  { title: "Seven-day streak", note: "Earned", progress: 100, icon: Flame, tone: "amber" as const },
  { title: "Roadmap milestone", note: "3 of 4 Beginner topics", progress: 75, icon: Trophy, tone: "blue" as const },
];

const certificates = [
  { title: "JavaScript Essentials", date: "Nov 2, 2026", skills: ["Functions", "DOM", "Async"] },
  { title: "Git and GitHub", date: "Oct 12, 2026", skills: ["Branching", "Pull requests"] },
];

const card = "rounded-[12px] border bg-card p-5";

export default function ProfilePage() {
  const data = sampleYear(END, 168, 12);
  const active = data.filter((d) => d.count > 0).length;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your developer journey</h1>
        <p className="mt-1 text-muted-foreground">Every skill learned. Every milestone earned.</p>
      </header>

      <section className={card + " flex flex-col gap-5 sm:flex-row sm:items-center"}>
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-chip-purple text-2xl font-semibold text-chip-purple-fg" aria-hidden="true">
          <UserInitials />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold"><UserName /></h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Zemen Labs member. Building thoughtful web experiences and learning with my campus community.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip tone="purple">Full Stack Development</Chip>
            <Chip tone="blue">Cybersecurity</Chip>
            <Chip>React</Chip>
            <Chip>Open source</Chip>
          </div>
        </div>
        <Chip tone="amber">
          <Flame className="h-3.5 w-3.5" />
          {user.streak}-day streak
        </Chip>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([v, l]) => (
          <div key={l} className="rounded-[12px] border bg-card p-4">
            <p className="text-3xl font-semibold tabular-nums">{v}</p>
            <p className="mt-1 text-sm text-muted-foreground">{l}</p>
          </div>
        ))}
      </div>

      <YearHeatmap data={data} endDate={END} active={active} />

      <div className="grid gap-6 lg:grid-cols-2">
        <WeeklyGoal doneHours={12} />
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
        <ul className="mt-3 grid gap-4 md:grid-cols-2">
          {certificates.map((c) => (
            <li key={c.title} className="rounded-[12px] border p-4">
              <p className="font-medium">{c.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Issued {c.date}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {c.skills.map((s) => (
                  <Chip key={s}>{s}</Chip>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <Button><Download className="h-4 w-4" />Download</Button>
                <Button><Share2 className="h-4 w-4" />Share</Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
