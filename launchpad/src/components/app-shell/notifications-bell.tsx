"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Award, Bell, CheckCircle2, Megaphone } from "lucide-react";
import { api } from "@/lib/api";
import { eventFull } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { SkeletonRows } from "@/components/ui/skeleton";

type Note = { id: string; kind: "announcement" | "review" | "certificate"; title: string; body: string; at: string; href: string; unread: boolean };
const icons = { announcement: Megaphone, review: CheckCircle2, certificate: Award };

export function NotificationsBell() {
  const { data, reload } = useResource<{ items: Note[]; unread: number }>("/notifications");
  const [open, setOpen] = useState(false);
  const [cleared, setCleared] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const unread = cleared ? 0 : (data?.unread ?? 0);

  useEffect(() => {
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) reload();
    if (!next && unread > 0) {
      setCleared(true);
      api("/notifications/read", { method: "POST", body: {} }).catch(() => setCleared(false));
    }
  };

  return (
    <div ref={box} className="relative" onKeyDown={(e) => e.key === "Escape" && open && toggle()}>
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        aria-expanded={open}
        onClick={toggle}
        className="relative grid h-9 w-9 place-items-center rounded-[8px] text-muted-foreground hover:bg-raised hover:text-foreground"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" aria-hidden="true" /> : null}
      </button>
      {open ? (
        <div role="dialog" aria-label="Notifications" className="absolute right-0 top-11 z-30 w-[min(22rem,calc(100vw-2rem))] rounded-[12px] border bg-card shadow-lg">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">Notifications</h2>
          {!data ? (
            <SkeletonRows label="Loading notifications" count={3} />
          ) : data.items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">Nothing new. Announcements, project reviews and certificates show up here.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y overflow-auto">
              {data.items.map((n) => {
                const Icon = icons[n.kind];
                return (
                  <li key={n.id}>
                    <Link href={n.href} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-raised">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-medium">
                          {n.title}
                          {n.unread && !cleared ? <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-label="New" /> : null}
                        </span>
                        <span className="line-clamp-2 block text-sm text-muted-foreground">{n.body}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{eventFull(n.at)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
