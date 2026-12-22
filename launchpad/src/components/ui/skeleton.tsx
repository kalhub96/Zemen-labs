import { cn } from "@/lib/utils";

/** A grey placeholder block. Pulses unless the visitor asked for reduced motion. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rounded-[8px] bg-border motion-safe:animate-pulse", className)} />;
}

function Status({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** A heading line plus a few text lines inside a card. */
export function SkeletonCard({ label = "Loading", lines = 3, className }: { label?: string; lines?: number; className?: string }) {
  return (
    <Status label={label} className={cn("rounded-[12px] border bg-card p-5", className)}>
      <Skeleton className="h-5 w-2/5" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-3/5" : "w-full")} />
        ))}
      </div>
    </Status>
  );
}

/** A grid of card placeholders, for course and certificate lists. */
export function SkeletonGrid({ label, count = 6 }: { label: string; count?: number }) {
  return (
    <Status label={label} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-[12px] border bg-card p-5">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="mt-4 h-5 w-3/4" />
          <Skeleton className="mt-2.5 h-3.5 w-full" />
          <Skeleton className="mt-2 h-3.5 w-2/3" />
          <Skeleton className="mt-4 h-2 w-full" />
        </div>
      ))}
    </Status>
  );
}

/** Rows in a list, for tables and admin lists. */
export function SkeletonRows({ label, count = 5, className }: { label: string; count?: number; className?: string }) {
  return (
    <Status label={label} className={cn("divide-y", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-3/4" />
          </div>
          <Skeleton className="hidden h-6 w-16 sm:block" />
        </div>
      ))}
    </Status>
  );
}

/** A whole page: title, intro and a content block. */
export function SkeletonPage({ label = "Loading" }: { label?: string }) {
  return (
    <Status label={label} className="space-y-6">
      <div className="space-y-2.5">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-40 w-full rounded-[12px]" />
          <Skeleton className="h-56 w-full rounded-[12px]" />
        </div>
        <Skeleton className="h-72 w-full rounded-[12px]" />
      </div>
    </Status>
  );
}

/** The app frame while the signed in user loads: top bar, sidebar and page. */
export function SkeletonShell() {
  return (
    <div role="status" aria-busy="true" className="flex min-h-screen">
      <span className="sr-only">Loading your account</span>
      <div aria-hidden="true" className="hidden w-60 shrink-0 space-y-3 border-r p-4 lg:block">
        <Skeleton className="h-8 w-32" />
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
      <div aria-hidden="true" className="min-w-0 flex-1">
        <div className="flex h-14 items-center gap-3 border-b px-4 sm:px-6">
          <Skeleton className="h-9 w-full max-w-sm" />
          <Skeleton className="ml-auto h-9 w-9 rounded-full" />
        </div>
        <div className="space-y-6 p-4 sm:p-6">
          <div className="space-y-2.5">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-40 w-full rounded-[12px]" />
          <Skeleton className="h-56 w-full rounded-[12px]" />
        </div>
      </div>
    </div>
  );
}
