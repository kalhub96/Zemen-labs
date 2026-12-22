"use client";

import { Award, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { CertificateActions } from "@/components/certificates/certificate-actions";
import { issuedOn } from "@/lib/certificates";
import type { CertificateItem, RoadmapDetail, RoadmapSummary } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { SkeletonGrid } from "@/components/ui/skeleton";

const card = "rounded-[12px] border bg-card p-5";

function Stages() {
  const list = useResource<{ items: RoadmapSummary[] }>("/roadmaps");
  const first = list.data?.items[0];
  const detail = useResource<RoadmapDetail>(first ? `/roadmaps/${first.id}` : null);
  const stages = detail.data?.stages.filter((s) => s.total > 0) ?? [];
  if (!first || stages.length === 0) return null;
  return (
    <section aria-labelledby="stages-h">
      <h2 id="stages-h" className="text-base font-semibold">{first.title} stages</h2>
      <p className="mt-1 text-sm text-muted-foreground">Finish the courses in a stage to complete it.</p>
      <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
        {stages.map((s) => {
          const started = s.done > 0;
          return (
            <li key={s.name} className={card}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">{s.name} stage</h3>
                {s.done === s.total ? <Chip tone="green">Completed</Chip> : started ? <Chip tone="purple">In progress</Chip> : (
                  <Chip>
                    <Lock className="h-3 w-3" />
                    Not started
                  </Chip>
                )}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Progress value={(s.done / s.total) * 100} label={`${s.name} stage progress`} className="flex-1" />
                <span className="text-xs tabular-nums text-muted-foreground">{s.done} of {s.total} topics</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CertificatesView() {
  const { data, error, reload } = useResource<{ items: CertificateItem[] }>("/certificates/mine");
  const items = data?.items ?? [];
  return (
    <div className="space-y-8">
      <section aria-labelledby="earned-h">
        <h2 id="earned-h" className="text-base font-semibold">
          Earned <span className="ml-1 text-sm font-normal text-muted-foreground">{items.length}</span>
        </h2>
        {error ? (
          <div role="alert" className="mt-3 rounded-[12px] border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button className="mt-3" onClick={reload}>Try again</Button>
          </div>
        ) : !data ? (
          <div className="mt-3"><SkeletonGrid label="Loading certificates" count={3} /></div>
        ) : items.length === 0 ? (
          <div className="mt-3 rounded-[12px] border bg-card p-10 text-center">
            <p className="font-medium">No certificates yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Finish every lesson of a course to earn your first one.</p>
            <Button href="/courses" variant="primary" className="mt-4">Explore courses</Button>
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((c) => (
              <li key={c.id} className={card}>
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-chip-amber text-chip-amber-fg">
                    <Award className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{c.title}</h3>
                    <p className="text-xs text-muted-foreground">Issued {issuedOn(c.issuedAt)} · {c.hours} hours · {c.credential}</p>
                  </div>
                </div>
                {c.skills.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {c.skills.map((s) => (
                      <Chip key={s}>{s}</Chip>
                    ))}
                  </div>
                ) : null}
                <div className="mt-4 flex flex-wrap items-start gap-2">
                  <Button href={`/certificates/${c.id}`}>View</Button>
                  <CertificateActions cert={c} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Stages />
    </div>
  );
}
