import { cn } from "@/lib/format";

/**
 * Placeholder blocks shown while a page streams in. They mirror the real
 * layout so nothing jumps when content arrives. The pulse is disabled
 * automatically for people who prefer reduced motion (see globals.css).
 */
export function Skeleton({ className }) {
  return <div aria-hidden className={cn("animate-pulse rounded-[var(--radius-control)] bg-line/70", className)} />;
}

/** Generic in-app page: title, a row of stat tiles, then a content panel. */
export function PageSkeleton({ tiles = 4, rows = 5 }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading</span>
      <div className="mb-8 space-y-3">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      {tiles > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: tiles }, (_, i) => (
            <div key={i} className="rounded-[var(--radius-panel)] border border-line bg-card p-5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-3 h-8 w-16" />
            </div>
          ))}
        </div>
      )}
      <div className="mt-6 rounded-[var(--radius-panel)] border border-line bg-card p-5 sm:p-6">
        <Skeleton className="h-5 w-40" />
        <div className="mt-5 space-y-4">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="hidden h-4 w-20 sm:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
