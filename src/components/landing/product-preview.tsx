import { Check, Flame, Lock } from "lucide-react";

const nodes = [
  { name: "HTML", meta: "Completed", state: "done" },
  { name: "CSS", meta: "Completed", state: "done" },
  { name: "JavaScript", meta: "In progress", state: "active" },
  { name: "React", meta: "Available", state: "open" },
  { name: "Next.js", meta: "Locked", state: "locked" },
] as const;

const week = [3, 5, 2, 6, 4, 7, 5];

/** A simple illustration of the product: a roadmap with progress and a streak. Decorative only. */
export function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[460px] pb-10 pl-6" role="img" aria-label="Preview of a learning roadmap with progress and a daily streak">
      <div className="rounded-[16px] border bg-card p-5 pb-24 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Full Stack roadmap</p>
            <p className="text-xs text-muted-foreground">Beginner stage</p>
          </div>
          <span className="rounded-full bg-chip-purple px-2.5 py-0.5 text-xs font-medium text-chip-purple-fg">3 of 4 done</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-track" aria-hidden="true">
          <div className="h-full w-3/4 rounded-full bg-primary" />
        </div>

        <ul className="relative mt-5 space-y-2.5" aria-hidden="true">
          <span className="absolute bottom-4 left-[15px] top-4 w-0.5 bg-chip-purple-fg/25" />
          {nodes.map((n) => (
            <li key={n.name} className="relative flex items-center gap-3">
              <span
                className={
                  "z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 " +
                  (n.state === "done"
                    ? "border-success bg-chip-green text-chip-green-fg"
                    : n.state === "active"
                      ? "border-primary bg-chip-purple text-chip-purple-fg"
                      : n.state === "open"
                        ? "border-primary bg-card"
                        : "border-dashed bg-raised text-muted-foreground")
                }
              >
                {n.state === "done" ? <Check className="h-4 w-4" /> : n.state === "locked" ? <Lock className="h-3.5 w-3.5" /> : null}
              </span>
              <div
                className={
                  "flex flex-1 items-center justify-between rounded-[10px] border px-3 py-2 text-sm " +
                  (n.state === "locked" ? "border-dashed bg-raised text-muted-foreground" : "bg-card")
                }
              >
                <span className="font-medium">{n.name}</span>
                <span className="text-xs text-muted-foreground">{n.meta}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="absolute bottom-0 left-0 w-56 rounded-[14px] border bg-card p-4 shadow-md" aria-hidden="true">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Flame className="h-4 w-4 text-warning" />
          12-day streak
        </div>
        <div className="mt-3 flex h-10 items-end gap-1.5">
          {week.map((h, i) => (
            <span key={i} className="flex-1 rounded-[3px] bg-primary" style={{ height: `${(h / 7) * 100}%` }} />
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Small, consistent steps</p>
      </div>
    </div>
  );
}
