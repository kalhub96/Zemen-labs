import { BookCheck, Clock, Flame, FolderCheck, type LucideIcon } from "lucide-react";

type Stat = { label: string; value: string; icon: LucideIcon; points: number[] };

const stats: Stat[] = [
  { label: "Learning hours", value: "86", icon: Clock, points: [3, 4, 4, 6, 5, 7, 9] },
  { label: "Courses completed", value: "5", icon: BookCheck, points: [1, 1, 2, 2, 3, 4, 5] },
  { label: "Projects completed", value: "3", icon: FolderCheck, points: [0, 1, 1, 1, 2, 2, 3] },
  { label: "Day streak", value: "12", icon: Flame, points: [2, 3, 5, 6, 8, 10, 12] },
];

function Sparkline({ points }: { points: number[] }) {
  const w = 96;
  const h = 28;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const d = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 2 - ((p - min) / span) * (h - 4);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-24 text-primary" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatTiles() {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, points }) => (
        <div key={label} className="rounded-[12px] border bg-card p-4">
          <div className="flex min-h-10 items-start gap-2 text-muted-foreground">
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="text-sm leading-5">{label}</span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-3xl font-semibold leading-none tabular-nums">{value}</span>
            <Sparkline points={points} />
          </div>
        </div>
      ))}
    </div>
  );
}
