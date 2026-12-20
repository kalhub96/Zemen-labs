"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUser } from "@/components/auth/user-provider";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/courses", label: "Courses" },
  { href: "/admin/roadmaps", label: "Roadmaps" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/submissions", label: "Submissions" },
];

/** Shows the admin pages to admins only. The API checks the role again on every request. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const pathname = usePathname();

  if (user.role !== "admin") {
    return (
      <div role="alert" className="mx-auto mt-10 max-w-md rounded-[12px] border bg-card p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-muted-foreground" />
        <h1 className="mt-3 text-lg font-semibold">Admins only</h1>
        <p className="mt-1 text-sm text-muted-foreground">You need an admin account to manage courses and events.</p>
        <Link href="/dashboard" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Admin</h1>
        <p className="mt-1 text-muted-foreground">Manage what your members see.</p>
      </header>
      <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => {
          const active = pathname === t.href || (t.href !== "/admin" && pathname.startsWith(t.href + "/"));
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px shrink-0 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition-colors",
                active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
