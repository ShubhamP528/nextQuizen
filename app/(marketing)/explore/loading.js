import { Skeleton } from "@/components/ui/Skeleton";

/** Library placeholder while quizzes load. */
export default function Loading() {
  return (
    <div role="status" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <span className="sr-only">Loading quizzes</span>
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <Skeleton className="mt-8 h-10 w-full max-w-xl" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded-[var(--radius-panel)] border border-line bg-card p-5">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="mt-3 h-3.5 w-full" />
            <Skeleton className="mt-2 h-3.5 w-2/3" />
            <Skeleton className="mt-5 h-3 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
