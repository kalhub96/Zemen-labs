import Link from "next/link";
import { Progress } from "@/components/ui/progress";

export function WeeklyGoal({ doneHours, goal }: { doneHours: number; goal: number }) {
  const pct = Math.min(100, Math.round((doneHours / goal) * 100));
  return (
    <section className="rounded-[12px] border bg-card p-5" aria-labelledby="goal-h">
      <h2 id="goal-h" className="text-base font-semibold">Weekly goal</h2>
      <p className="mt-3 text-sm">
        <span className="text-2xl font-semibold tabular-nums">{goal}</span> hours per week
        <Link href="/settings" className="ml-3 text-xs text-primary underline-offset-2 hover:underline">Change in settings</Link>
      </p>
      <div className="mt-4 flex items-center gap-3">
        <Progress value={pct} label="Weekly goal progress" className="flex-1" />
        <span className="text-sm tabular-nums text-muted-foreground">{doneHours} of {goal} hours</span>
      </div>
      {doneHours >= goal ? <p className="mt-3 text-sm font-medium text-success" role="status">Goal reached this week</p> : null}
    </section>
  );
}
