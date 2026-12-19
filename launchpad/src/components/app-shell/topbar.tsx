"use client";

import { Bell, Flame, Menu, Search } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { useUser } from "@/components/auth/user-provider";
import { useStats } from "@/components/progress/stats-provider";

export function Topbar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const { user } = useUser();
  const { stats } = useStats();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card px-4 sm:px-6">
      <button
        type="button"
        aria-label="Open menu"
        onClick={onOpenMobile}
        className="grid h-9 w-9 place-items-center rounded-[8px] text-muted-foreground hover:bg-raised lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <label className="relative min-w-0 max-w-xl flex-1">
        <span className="sr-only">Search</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder="Search courses, roadmaps and projects"
          className="h-10 w-full rounded-[8px] border bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground"
        />
      </label>

      <div className="ml-auto flex items-center gap-2">
        {stats ? (
          <Chip tone="amber" className="hidden sm:inline-flex">
            <Flame className="h-3.5 w-3.5" />
            {stats.streak}-day streak
          </Chip>
        ) : null}
        <button
          type="button"
          aria-label="Notifications"
          className="relative grid h-9 w-9 place-items-center rounded-[8px] text-muted-foreground hover:bg-raised hover:text-foreground"
        >
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
        </button>
        <span
          className="grid h-9 w-9 place-items-center rounded-full bg-chip-purple text-xs font-semibold text-chip-purple-fg"
          aria-label={user.name}
        >
          {user.initials}
        </span>
      </div>
    </header>
  );
}
