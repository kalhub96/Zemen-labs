"use client";

import { Flame, Menu } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { useUser } from "@/components/auth/user-provider";
import { useStats } from "@/components/progress/stats-provider";
import { GlobalSearch } from "./global-search";
import { NotificationsBell } from "./notifications-bell";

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

      <GlobalSearch />

      <div className="ml-auto flex items-center gap-2">
        {stats ? (
          <Chip tone="amber" className="hidden sm:inline-flex">
            <Flame className="h-3.5 w-3.5" />
            {stats.streak}-day streak
          </Chip>
        ) : null}
        <NotificationsBell />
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
