import FlagBadge from "@/components/results/FlagBadge";
import Link from "next/link";
import { notFound } from "next/navigation";
import connectDB from "@/lib/db";
import { getContext } from "@/lib/context";
import { ApiError } from "@/lib/errors";
import { getQuizOrThrow, resolveAccess } from "@/lib/services/quizzes";
import { getLeaderboard } from "@/lib/services/attempts";
import { Avatar, Button, Card, EmptyState, tableClasses } from "@/components/ui";
import Icon from "@/components/shell/icons";
import { cn, formatDuration, pct, timeAgo } from "@/lib/format";

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    await connectDB();
    const quiz = await getQuizOrThrow(id);
    if (quiz.visibility === "public" && quiz.status === "published") {
      // Leaderboards list people's names (often students): never put them in search results
      return { title: `Leaderboard: ${quiz.title}`, robots: { index: false, follow: true } };
    }
  } catch {
    // generic title below
  }
  return { title: "Leaderboard", robots: { index: false, follow: false } };
}

export default async function LeaderboardPage({ params }) {
  const { id } = await params;
  await connectDB();
  const ctx = await getContext();

  let quiz;
  try {
    quiz = await getQuizOrThrow(id);
  } catch (e) {
    if (e instanceof ApiError) notFound();
    throw e;
  }
  const access = await resolveAccess(quiz, ctx);
  if (!access.canSee) notFound();
  if (quiz.settings?.showLeaderboard === false && !access.canManage) notFound();

  const rows = await getLeaderboard(quiz._id);
  const me = ctx?.user.id;
  const myRow = me ? rows.find((r) => r.userId === me) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/take/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <Icon name="arrowLeft" className="size-4" />
        Back to quiz
      </Link>
      <header className="mt-3 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold sm:text-[32px]">Leaderboard</h1>
          <p className="mt-1 text-ink-2">{quiz.title}</p>
          <p className="mt-1 text-sm text-muted">Each person&apos;s best attempt. Ties go to whoever finished faster.</p>
        </div>
        {myRow && (
          <p className="rounded-[var(--radius-control)] border border-brand/20 bg-brand-soft px-3 py-2 text-sm text-brand-strong">
            You&apos;re ranked <strong className="tabular">{myRow.rank}</strong> of {rows.length}
          </p>
        )}
      </header>

      {rows.length === 0 ? (
        <EmptyState title="No one has finished this quiz yet" action={<Button href={`/take/${id}`}>Take the quiz</Button>}>
          Finish it first and your name goes at the top.
        </EmptyState>
      ) : (
        <Card pad={false}>
          <div className={tableClasses.wrap}>
            <table className={cn(tableClasses.table, "min-w-[480px]")}>
              <caption className="sr-only">Top {rows.length} scores for {quiz.title}</caption>
              <thead>
                <tr>
                  <th scope="col" className={cn(tableClasses.th, "w-16")}>Rank</th>
                  <th scope="col" className={tableClasses.th}>Name</th>
                  <th scope="col" className={cn(tableClasses.th, "text-right")}>Score</th>
                  <th scope="col" className={cn(tableClasses.th, "text-right")}>Time</th>
                  <th scope="col" className={cn(tableClasses.th, "hidden text-right sm:table-cell")}>When</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const isMe = r.userId === me;
                  return (
                    <tr key={r.userId} className={cn(isMe ? "bg-brand-soft/70" : tableClasses.row)} aria-current={isMe ? "true" : undefined}>
                      <td className={tableClasses.td}>
                        <span
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-full border-[1.5px] font-display text-[13px] font-semibold tabular",
                            r.rank === 1 ? "border-ink bg-ink text-white" : r.rank <= 3 ? "border-ink text-ink" : "border-transparent text-ink-2"
                          )}
                        >
                          {r.rank}
                        </span>
                      </td>
                      <td className={tableClasses.td}>
                        <span className="flex items-center gap-3">
                          <Avatar name={r.name} size={28} />
                          <span className="font-medium">
                            {r.name}
                            {isMe && <span className="ml-1.5 text-sm font-normal text-brand-strong">(you)</span>}
                          </span>
                          {r.flagged && <FlagBadge tabSwitches={r.tabSwitches} penalty={r.penalty} compact />}
                        </span>
                      </td>
                      <td className={cn(tableClasses.td, "text-right font-display text-base font-semibold tabular")}>{pct(r.score)}</td>
                      <td className={cn(tableClasses.td, "text-right text-ink-2 tabular")}>{formatDuration(r.durationSeconds)}</td>
                      <td className={cn(tableClasses.td, "hidden text-right text-muted sm:table-cell")}>{timeAgo(r.submittedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
