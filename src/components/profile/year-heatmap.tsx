"use client";

import ContributionSkyline from "@/components/ui/contribution-skyline";
import type { Day } from "@/lib/activity";

export function YearHeatmap({ data, endDate, active }: { data: Day[]; endDate: string; active: number }) {
  return (
    <ContributionSkyline
      data={data}
      endDate={endDate}
      palette="grape"
      defaultView="2d"
      unit="lesson"
      title={
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-semibold">A year of showing up</span>
          <span className="text-sm text-muted-foreground">{active} active days</span>
        </span>
      }
      footer="Small, consistent steps make a difference."
    />
  );
}
