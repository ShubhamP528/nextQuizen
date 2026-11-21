import { Skeleton } from "@/components/ui/Skeleton";

/** Start-screen placeholder while the quiz loads. */
export default function Loading() {
  return (
    <div role="status" className="mx-auto max-w-2xl rounded-[var(--radius-panel)] border border-line bg-card p-6 sm:p-8">
      <span className="sr-only">Loading quiz</span>
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="mt-3 h-4 w-1/2" />
      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-control)] border border-line bg-line sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="bg-card p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-2 h-5 w-12" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-8 h-12 w-32" />
    </div>
  );
}
