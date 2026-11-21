import Link from "next/link";
import { pageUser } from "@/lib/context";
import { listMyAttempts } from "@/lib/services/attempts";
import { Button, Card, EmptyState, PageHeader, ResultBadge, tableClasses } from "@/components/ui";
import { cn, formatDate, formatDuration, pct } from "@/lib/format";

export const metadata = { title: "My results" };

export default async function ResultsPage() {
  const ctx = await pageUser();
  const attempts = await listMyAttempts(ctx, { limit: 200 });

  return (
    <>
      <PageHeader title="My results" description="Every quiz you've submitted, newest first. Open one to review your answers." />

      {attempts.length === 0 ? (
        <EmptyState
          title="No results yet"
          action={
            <>
              <Button href="/dashboard" variant="secondary">
                Go to dashboard
              </Button>
              <Button href="/explore">Explore public quizzes</Button>
            </>
          }
        >
          When you submit a quiz, your score and answers are kept here.
        </EmptyState>
      ) : (
        <Card pad={false}>
          <div className={tableClasses.wrap}>
            <table className={tableClasses.table}>
              <caption className="sr-only">Your submitted attempts</caption>
              <thead>
                <tr>
                  <th scope="col" className={tableClasses.th}>Quiz</th>
                  <th scope="col" className={cn(tableClasses.th, "text-right")}>Score</th>
                  <th scope="col" className={tableClasses.th}>Result</th>
                  <th scope="col" className={cn(tableClasses.th, "text-right")}>Correct</th>
                  <th scope="col" className={cn(tableClasses.th, "text-right")}>Time</th>
                  <th scope="col" className={tableClasses.th}>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id} className={tableClasses.row}>
                    <td className={tableClasses.td}>
                      <Link href={`/results/${a.id}`} className="font-semibold text-ink hover:text-brand hover:underline">
                        {a.quizTitle}
                      </Link>
                      {a.attemptNumber > 1 && <span className="ml-2 text-[13px] text-muted">Attempt {a.attemptNumber}</span>}
                    </td>
                    <td className={cn(tableClasses.td, "text-right font-display text-base font-semibold tabular")}>{pct(a.score)}</td>
                    <td className={tableClasses.td}>
                      <ResultBadge passed={a.passed} />
                    </td>
                    <td className={cn(tableClasses.td, "text-right text-ink-2 tabular")}>
                      {a.correct}/{a.total}
                    </td>
                    <td className={cn(tableClasses.td, "text-right text-ink-2 tabular")}>{formatDuration(a.durationSeconds)}</td>
                    <td className={cn(tableClasses.td, "text-muted")}>{formatDate(a.submittedAt, { time: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
