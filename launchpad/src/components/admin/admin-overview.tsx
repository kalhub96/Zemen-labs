"use client";

import Link from "next/link";
import { BookOpen, CalendarDays, ClipboardCheck, FilePen, Users } from "lucide-react";
import { useResource } from "@/lib/use-resource";
import type { Page } from "@/lib/content";

function Tile({ label, value, href, icon: Icon, note }: { label: string; value: number | null; href: string; icon: typeof Users; note: string }) {
  return (
    <Link href={href} className="rounded-[12px] border bg-card p-5 transition-colors hover:bg-raised">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value ?? "..."}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </Link>
  );
}

export function AdminOverview() {
  const live = useResource<Page<unknown>>("/courses?status=published&limit=1");
  const drafts = useResource<Page<unknown>>("/courses?status=draft&limit=1");
  const events = useResource<Page<unknown>>("/events?limit=1");
  const review = useResource<Page<unknown>>("/submissions?status=submitted&limit=1");
  const members = useResource<Page<unknown>>("/users?limit=1");
  const failed = live.error || drafts.error || events.error || members.error || review.error;

  return (
    <div className="space-y-4">
      {failed ? (
        <p role="alert" className="rounded-[8px] border border-error/40 bg-chip-red px-3 py-2 text-sm text-chip-red-fg">
          {failed}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Tile label="Published courses" value={live.data?.total ?? null} href="/admin/courses" icon={BookOpen} note="Visible to members" />
        <Tile label="Draft courses" value={drafts.data?.total ?? null} href="/admin/courses" icon={FilePen} note="Only admins see these" />
        <Tile label="Upcoming events" value={events.data?.total ?? null} href="/admin/events" icon={CalendarDays} note="Starting from now" />
        <Tile label="To review" value={review.data?.total ?? null} href="/admin/submissions" icon={ClipboardCheck} note="Submitted projects waiting" />
        <Tile label="Members" value={members.data?.total ?? null} href="/admin" icon={Users} note="Everyone in your club" />
      </div>
    </div>
  );
}
