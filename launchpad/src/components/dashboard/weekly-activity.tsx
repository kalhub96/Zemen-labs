"use client";

import { useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

import { useStats } from "@/components/progress/stats-provider";

export function WeeklyActivity() {
  const [view, setView] = useState<"chart" | "table">("chart");
  const { stats } = useStats();
  const week = (stats?.week ?? []).map((d) => ({ day: d.label, hours: d.hours }));
  const max = Math.max(4, ...week.map((d) => d.hours));
  const total = Math.round(week.reduce((s, d) => s + d.hours, 0) * 10) / 10;

  return (
    <section className="rounded-[12px] border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Weekly activity</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{stats ? `${total} hours of learning in the last 7 days` : "Loading"}</p>
        </div>
        <div role="group" aria-label="Activity view" className="inline-flex rounded-[8px] border p-0.5">
          {(
            [
              ["chart", BarChart3, "Chart view"],
              ["table", Table2, "Table view"],
            ] as const
          ).map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              aria-label={label}
              title={label}
              onClick={() => setView(key)}
              className={cn(
                "grid h-7 w-8 place-items-center rounded-[6px] transition-colors",
                view === key ? "bg-chip-purple text-chip-purple-fg" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>

      {view === "chart" ? (
        <div className="mt-6 flex h-44 items-end gap-3 sm:gap-5" role="img" aria-label="Hours learned per day this week">
          {week.map((d) => (
            <div key={d.day} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-xs font-medium tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {d.hours}h
              </span>
              <div className="flex w-full flex-1 items-end rounded-[6px] bg-raised">
                <div
                  className="w-full rounded-[6px] bg-primary"
                  style={{ height: `${(d.hours / max) * 100}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground">{d.day}</span>
            </div>
          ))}
        </div>
      ) : (
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 font-medium">Day</th>
              <th className="py-2 text-right font-medium">Hours</th>
            </tr>
          </thead>
          <tbody>
            {week.map((d) => (
              <tr key={d.day} className="border-b last:border-0">
                <td className="py-2">{d.day}</td>
                <td className="py-2 text-right tabular-nums">{d.hours}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
