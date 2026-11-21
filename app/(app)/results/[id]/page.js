import FlagBadge from "@/components/results/FlagBadge";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageUser } from "@/lib/context";
import { ApiError } from "@/lib/errors";
import { getAttemptReview, getStartInfo } from "@/lib/services/attempts";
import { Badge, Button, Card } from "@/components/ui";
import Icon from "@/components/shell/icons";
import AnswerReview from "@/components/results/AnswerReview";
import { formatDate, formatDuration, pct } from "@/lib/format";

export const metadata = { title: "Result", robots: { index: false } };

export default async function ResultPage({ params }) {
  const { id } = await params;
  const ctx = await pageUser();

  let review;
  try {
    review = await getAttemptReview(ctx, id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    if (e instanceof ApiError) return <Unavailable message={e.message} />;
    throw e;
  }

  const { quiz, taker } = review;
  const viewingOther = review.canManage && !taker.isMe;

  // Offer another go only when the quiz would actually let them start one
  let canRetry = false;
  if (taker.isMe) {
    try {
      const info = await getStartInfo(ctx, quiz.id);
      canRetry = info.access.canTake && (info.attemptsLeft === null || info.attemptsLeft > 0 || info.hasInProgress);
    } catch {
      canRetry = false;
    }
  }

  const score = Math.round(review.score * 10) / 10;
  const wrong = review.questions.filter((q) => q.selected && !q.isCorrect).length;
  const skipped = review.questions.filter((q) => !q.selected).length;

  return (
    <div className="mx-auto max-w-4xl">
      {viewingOther ? (
        <Link href={`/assessments/${quiz.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
          <Icon name="arrowLeft" className="size-4" />
          Back to results for {quiz.title}
        </Link>
      ) : (
        <Link href="/results" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
          <Icon name="arrowLeft" className="size-4" />
          My results
        </Link>
      )}

      {/* The score: the one highlighted thing on the page */}
      <Card className="mt-4 overflow-hidden p-0 sm:p-0">
        <div className="grid md:grid-cols-[1.1fr_1fr]">
          <div className="ruled px-6 py-8 sm:px-10 sm:py-10">
            <p className="text-sm font-semibold text-ink-2">
              {viewingOther ? `${taker.name}'s score` : "Your score"}
              <span className="font-normal text-muted"> on {quiz.title}</span>
            </p>
            <p className="mt-3 font-display text-[76px] leading-none font-bold tracking-tight tabular sm:text-[104px]">
              <span className="highlight animate-mark">
                {score}
                <span className="text-[0.5em] align-[0.55em]">%</span>
              </span>
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span
                className={
                  review.passed
                    ? "inline-flex items-center gap-1.5 rounded-full bg-pass px-3 py-1 text-sm font-semibold text-white"
                    : "inline-flex items-center gap-1.5 rounded-full bg-pen px-3 py-1 text-sm font-semibold text-white"
                }
              >
                {review.passed && <Icon name="check" className="size-4" strokeWidth={2.4} />}
                {review.passed ? "Passed" : "Not passed"}
              </span>
              <span className="text-sm text-ink-2">Pass mark {pct(quiz.passingScore)}</span>
            </div>
            {review.submitReason === "time" && (
              <p className="mt-4 text-sm text-warn">Time ran out, so the answers saved at that moment were submitted automatically.</p>
            )}
            {review.submitReason === "tab_switch" && (
              <p className="mt-4 text-sm text-pen">
                The test was submitted automatically after leaving the page {review.integrity.tabSwitches} times.
              </p>
            )}
            {review.integrity.flagged && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink-2">
                <FlagBadge tabSwitches={review.integrity.tabSwitches} />
                {review.integrity.penalty > 0 && (
                  <span className="tabular">
                    {pct1(review.integrity.penalty)} deducted from {pct1(review.integrity.rawScore)}
                  </span>
                )}
              </div>
            )}
          </div>

          <dl className="grid grid-cols-2 content-center gap-x-6 gap-y-5 border-t border-line bg-card px-6 py-8 sm:px-10 md:border-t-0 md:border-l">
            <Stat label="Correct" value={`${review.correct} of ${review.total}`} />
            <Stat label="Points" value={`${fmtPoints(review.pointsEarned)} of ${fmtPoints(review.pointsTotal)}`} />
            <Stat label="Time taken" value={formatDuration(review.durationSeconds)} />
            <Stat label="Attempt" value={`#${review.attemptNumber}`} />
            <div className="col-span-2">
              <dt className="text-[13px] text-muted">Submitted</dt>
              <dd className="mt-0.5 font-medium">{formatDate(review.submittedAt, { time: true })}</dd>
            </div>
          </dl>
        </div>
      </Card>

      <div className="mt-5 flex flex-wrap gap-2">
        {viewingOther ? (
          <Button variant="secondary" href={`/assessments/${quiz.id}`}>
            All results
          </Button>
        ) : (
          <Button variant="secondary" href="/dashboard">
            Back to dashboard
          </Button>
        )}
        {canRetry && <Button href={`/take/${quiz.id}`}>Try again</Button>}
        {quiz.showLeaderboard && (
          <Button variant="ghost" href={`/take/${quiz.id}/leaderboard`}>
            <Icon name="trophy" className="size-4" />
            Leaderboard
          </Button>
        )}
      </div>

      <section className="mt-10" aria-labelledby="review-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="review-heading" className="text-xl font-semibold">
            Answers
          </h2>
          {review.revealed && (
            <div className="flex flex-wrap gap-2">
              <Badge tone="pass">{review.correct} correct</Badge>
              {wrong > 0 && <Badge tone="fail">{wrong} incorrect</Badge>}
              {skipped > 0 && <Badge>{skipped} not answered</Badge>}
            </div>
          )}
        </div>

        {review.revealed ? (
          <AnswerReview questions={review.questions} viewer={viewingOther ? taker.name : null} />
        ) : (
          <Card className="ruled">
            <h3 className="font-semibold">Answers aren&apos;t shown yet</h3>
            <p className="mt-1 max-w-prose text-sm text-ink-2">{hiddenReason(quiz)}</p>
          </Card>
        )}
      </section>
    </div>
  );
}

function hiddenReason(quiz) {
  if (quiz.revealAnswers === "after_due") {
    return quiz.dueAt
      ? `The correct answers are shown after the due date, ${formatDate(quiz.dueAt, { time: true })}. Come back then to see where you went wrong.`
      : "The correct answers are shown once this quiz closes.";
  }
  return "Whoever set this quiz has chosen not to share the correct answers. Your score above is final.";
}

const fmtPoints = (n) => (Number.isInteger(n) ? n : Number(n).toFixed(1));

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 font-display text-xl font-semibold tabular">{value}</dd>
    </div>
  );
}

function Unavailable({ message }) {
  return (
    <Card className="mx-auto max-w-lg text-center sm:p-8">
      <h1 className="text-2xl font-bold">This result isn&apos;t available</h1>
      <p className="mt-2 text-ink-2">{message}</p>
      <div className="mt-6 flex justify-center">
        <Button href="/results">My results</Button>
      </div>
    </Card>
  );
}

/** Percentage with one decimal only when needed (66.7%, 25%). */
const pct1 = (n) => pct(n, Number.isInteger(n) ? 0 : 1);
