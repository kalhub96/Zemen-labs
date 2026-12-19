"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, LogOut, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { useUser } from "@/components/auth/user-provider";
import { NAV } from "./nav";
import { useStats } from "@/components/progress/stats-provider";

export function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onCloseMobile,
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const { user, signOut } = useUser();
  const { stats } = useStats();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}
      <aside
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-card transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:transition-[width]",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "lg:w-[68px]" : "lg:w-64",
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b px-4">
          <Image
            src="/brand/zemen-mark.png"
            alt="Zemen Labs logo"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-[8px]"
          />
          <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
            <p className="truncate text-sm font-semibold leading-tight">Zemen Labs</p>
            <p className="truncate text-xs text-muted-foreground">The era of innovation</p>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={onCloseMobile}
            className="grid h-8 w-8 place-items-center rounded-[8px] text-muted-foreground hover:bg-raised lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.filter((n) => !n.adminOnly || user.role === "admin").map(({ label, href, icon: Icon, also }) => {
            const badge = href === "/learning" ? stats?.active : undefined;
            const active =
              pathname === href ||
              pathname.startsWith(href + "/") ||
              (also?.some((p) => pathname === p || pathname.startsWith(p + "/")) ?? false);
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                onClick={onCloseMobile}
                className={cn(
                  "relative flex h-10 items-center gap-3 rounded-[8px] px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-chip-purple text-chip-purple-fg"
                    : "text-muted-foreground hover:bg-raised hover:text-foreground",
                  collapsed && "lg:justify-center lg:px-0",
                )}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-primary" aria-hidden="true" />
                )}
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className={cn("flex-1 truncate", collapsed && "lg:hidden")}>{label}</span>
                {badge ? (
                  <span
                    className={cn(
                      "rounded-full bg-chip-neutral px-2 py-0.5 text-[11px] font-medium text-chip-neutral-fg",
                      collapsed && "lg:hidden",
                    )}
                  >
                    {badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-3">
          <div className={cn("flex items-center gap-3", collapsed && "lg:flex-col")}>
            <Link
              href="/profile"
              title={collapsed ? user.name : undefined}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-[8px] p-1 hover:bg-raised"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-chip-purple text-xs font-semibold text-chip-purple-fg">
                {user.initials}
              </span>
              <span className={cn("min-w-0", collapsed && "lg:hidden")}>
                <span className="block truncate text-sm font-medium leading-tight">{user.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{user.roleLabel}</span>
              </span>
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] text-muted-foreground transition-colors hover:bg-raised hover:text-foreground"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </button>
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="mt-2 hidden h-9 w-full items-center justify-center gap-2 rounded-[8px] text-xs text-muted-foreground hover:bg-raised hover:text-foreground lg:flex"
          >
            <ChevronsLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
            <span className={cn(collapsed && "hidden")}>Collapse</span>
          </button>
        </div>
      </aside>
    </>
  );
}
