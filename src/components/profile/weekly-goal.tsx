"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export function WeeklyGoal({ doneHours }: { doneHours: number }) {
  const [goal, setGoal] = useState(5);
  const pct = Math.min(100, Math.round((doneHours / goal) * 100));

  return (
    <section className="rounded-[12px] border bg-card p-5" aria-labelledby="goal-h">
      <h2 id="goal-h" className="text-base font-semibold">Weekly goal</h2>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" aria-label="Decrease goal" onClick={() => setGoal((g) => Math.max(1, g - 1))} className="grid h-8 w-8 place-items-center rounded-[8px] border hover:bg-raised">
          <Minus className="h-4 w-4" />
        </button>
        <p className="text-sm">
          <span className="text-2xl font-semibold tabular-nums">{goal}</span> hours per week
        </p>
        <button type="button" aria-label="Increase goal" onClick={() => setGoal((g) => Math.min(40, g + 1))} className="grid h-8 w-8 place-items-center rounded-[8px] border hover:bg-raised">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Progress value={pct} label="Weekly goal progress" className="flex-1" />
        <span className="text-sm tabular-nums text-muted-foreground">{doneHours} of {goal} hours</span>
      </div>
      {doneHours >= goal ? (
        <p className="mt-3 text-sm font-medium text-success" role="status">Goal reached this week</p>
      ) : null}
    </section>
  );
}
