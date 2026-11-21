import FlagBadge from "@/components/results/FlagBadge";
import Link from "next/link";
import { pageUser } from "@/lib/context";
import { getQuizAnalytics } from "@/lib/services/analytics";
import { getQuizOrThrow } from "@/lib/services/quizzes";
import { getOrganization } from "@/lib/services/orgs";
import { termsFor } from "@/lib/terminology";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Meter,
  PageHeader,
  ResultBadge,
  StatTile,
  letterFor,
  tableClasses as t,
} from "@/components/ui";
import Icon from "@/components/shell/icons";
import { guard } from "@/components/assessments/guard";
import { StatusBadge, audienceLabel } from "@/components/assessments/labels";
import ShareButton from "@/components/assessments/ShareButton";
import QuizActions from "@/components/assessments/QuizActions";
import DistributionChart from "@/components/assessments/DistributionChart";
import { cn, formatDate, formatDuration, pct, plural } from "@/lib/format";

export const metadata = { title: "Overview" };

const HARD_THRESHOLD = 40;

export default async function AssessmentOverviewPage({ params }) {
  const { id } = await params;
  const ctx = await pageUser();
  // People who can't manage this quiz are sent to its take page instead
  const data = await guard(() => getQuizAnalytics(ctx, id), `/take/${id}`);
  const quiz = await guard(() => getQuizOrThrow(id));

  let terms = ctx.terms;
  let orgName = null;
  if (quiz.org) {
    const o = ctx.org?.id === String(quiz.org) ? ctx.org : await getOrganization(quiz.org);
    if (o) {
      terms = termsFor(o.type);
      orgName = o.name;
    }
  }
  const noun = terms.assessment.toLowerCase();
  const { summary, completion, items } = data;
  const none = summary.participants === 0;
  const passingScore = quiz.settings?.passingScore ?? 60;

  const facts = [
    ["Audience", audienceLabel(quiz.visibility, terms, orgName)],
    ["Questions", `${quiz.questions.length} (${plural(quiz.questions.reduce((s, q) => s + (q.points ?? 1), 0), "point")})`],
    ["Pass mark", `${passingScore}%`],
    ["Time limit", quiz.settings?.timeLimitMinutes ? `${quiz.settings.timeLimitMinutes} min` : "None"],
    ["Attempts", quiz.settings?.maxAttempts ? `Up to ${quiz.settings.maxAttempts}` : "Unlimited"],
    ["Opens", quiz.availableFrom ? formatDate(quiz.availableFrom, { time: true }) : "When published"],
    ["Due", quiz.dueAt ? formatDate(quiz.dueAt, { time: true }) : "No due date"],
  ];

  return (
    <>
      <PageHeader
        back={
          <Link href="/assessments" className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
            <Icon name="arrowLeft" className="size-4" />
            {terms.assessments}
          </Link>
        }
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{quiz.title}</span>
            <StatusBadge status={quiz.status} />
          </span>
        }
        description={quiz.category || undefined}
        actions={
          <>
            <ShareButton quizId={id} />
            <Button variant="secondary" href={`/take/${id}`}>
              Preview
            </Button>
            <Button variant="secondary" href={`/assessments/${id}/edit`}>
              <Icon name="edit" className="size-4" /> Edit
            </Button>
            <QuizActions quizId={id} status={quiz.status} attempts={summary.attempts} noun={noun} />
          </>
        }
      />

      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-3 rounded-[var(--radius-panel)] border border-line bg-card px-5 py-4 sm:grid-cols-4 lg:grid-cols-7">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[13px] text-muted">{label}</dt>
            <dd className="text-sm font-semibold leading-snug break-words">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <StatTile label="People who took it" value={summary.participants} detail={`${plural(summary.attempts, "attempt")} in total`} />
        <StatTile label="Average score" value={none ? "—" : pct(summary.average)} detail="Best attempt per person" />
        <StatTile label="Median score" value={none ? "—" : pct(summary.median)} detail={none ? undefined : `Range ${pct(summary.lowest)} to ${pct(summary.highest)}`} />
        <StatTile label="Pass rate" value={none ? "—" : pct(summary.passRate)} tone={none ? undefined : summary.passRate >= 50 ? "pass" : "fail"} />
        <StatTile label="Average time" value={none ? "—" : formatDuration(summary.averageDurationSeconds)} />
      </div>

      {completion && (
        <Card className="mt-6">
          <CardHeader
            title="Completion"
            description={`${completion.completed} of ${plural(completion.expected, "person", "people")} expected have submitted.`}
          />
          <Meter
            value={completion.expected ? (completion.completed / completion.expected) * 100 : 0}
            tone={completion.completed === completion.expected && completion.expected > 0 ? "pass" : "brand"}
            label="Completion"
            className="h-2"
          />
          {completion.pending.length > 0 ? (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold">Still to submit ({completion.pending.length})</h3>
              <ul className="flex flex-wrap gap-1.5">
                {completion.pending.slice(0, 40).map((p) => (
                  <li key={p.id}>
                    <span className="inline-block rounded-full border border-line bg-paper px-2.5 py-1 text-[13px]" title={p.email}>
                      {p.name}
                      {p.externalId ? <span className="text-muted"> ({p.externalId})</span> : null}
                    </span>
                  </li>
                ))}
                {completion.pending.length > 40 && (
                  <li className="px-2 py-1 text-[13px] text-muted">and {completion.pending.length - 40} more</li>
                )}
              </ul>
            </div>
          ) : completion.expected > 0 ? (
            <p className="mt-3 text-sm font-medium text-pass">Everyone has submitted.</p>
          ) : (
            <p className="mt-3 text-sm text-muted">Nobody is in the audience yet. Add people or {terms.groups.toLowerCase()} to assign it.</p>
          )}
        </Card>
      )}

      {none ? (
        <EmptyState
          className="mt-6"
          title="No submissions yet"
          action={quiz.status === "published" ? <ShareButton quizId={id} variant="primary" /> : undefined}
        >
          {quiz.status === "draft"
            ? `Publish this ${noun} so people can take it. Scores, the distribution and question analysis appear here as submissions come in.`
            : `Share the link or wait for your audience. Scores, the distribution and question analysis appear here as submissions come in.`}
        </EmptyState>
      ) : (
        <>
          <Card className="mt-6">
            <CardHeader title="Score distribution" />
            <DistributionChart bands={data.distribution} passingScore={passingScore} />
          </Card>

          <Card className="mt-6" pad={false}>
            <div className="p-5 pb-0 sm:p-6 sm:pb-0">
              <CardHeader
                title="Question analysis"
                description={`How often each question was answered correctly. Under ${HARD_THRESHOLD}% is flagged as hard; check the wording and the answer key.`}
              />
            </div>
            <div className={t.wrap}>
              <table className={t.table}>
                <thead>
                  <tr>
                    <th className={cn(t.th, "w-10")}>#</th>
                    <th className={t.th}>Question</th>
                    <th className={cn(t.th, "w-44")}>Answered correctly</th>
                    <th className={t.th}>Picks per option</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const hard = item.correctRate !== null && item.correctRate < HARD_THRESHOLD;
                    return (
                      <tr key={item.index} className={t.row}>
                        <td className={cn(t.td, "font-display font-semibold tabular text-muted")}>{item.index + 1}</td>
                        <td className={cn(t.td, "max-w-md")}>
                          <p className="line-clamp-2">{item.question}</p>
                          {hard && (
                            <Badge tone="fail" className="mt-1">
                              Hard
                            </Badge>
                          )}
                        </td>
                        <td className={t.td}>
                          {item.correctRate === null ? (
                            <span className="text-muted">No answers</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Meter value={item.correctRate} tone={hard ? "fail" : "pass"} className="w-20" label={`Question ${item.index + 1} answered correctly`} />
                              <span className="tabular font-semibold">{pct(item.correctRate)}</span>
                            </div>
                          )}
                        </td>
                        <td className={t.td}>
                          <ul className="flex flex-wrap gap-1.5">
                            {item.picks.map((p, j) => (
                              <li
                                key={j}
                                title={`${letterFor(j)}: ${p.option}${p.isAnswer ? " (correct answer)" : ""}`}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs tabular",
                                  p.isAnswer ? "border-pass/40 bg-pass-soft font-semibold text-pass" : "border-line text-ink-2"
                                )}
                              >
                                {letterFor(j)}
                                <span>{p.count}</span>
                                {p.isAnswer && <span className="sr-only">(correct answer)</span>}
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="mt-6" pad={false}>
            <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
              <CardHeader title="Submissions" description={`All ${plural(data.attempts.length, "attempt")}, newest first.`} className="mb-4" />
              <Button variant="secondary" size="sm" href={`/api/quizzes/${id}/export`} prefetch={false} download>
                <Icon name="download" className="size-4" /> Export CSV
              </Button>
            </div>
            <div className={t.wrap}>
              <table className={t.table}>
                <thead>
                  <tr>
                    <th className={t.th}>Name</th>
                    <th className={t.th}>ID</th>
                    <th className={cn(t.th, "text-right")}>Attempt</th>
                    <th className={cn(t.th, "text-right")}>Score</th>
                    <th className={t.th}>Result</th>
                    <th className={cn(t.th, "text-right")}>Time</th>
                    <th className={t.th}>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {data.attempts.map((a) => (
                    <tr key={a.id} className={t.row}>
                      <td className={t.td}>
                        <Link href={`/results/${a.id}`} className="font-semibold hover:text-brand hover:underline">
                          {a.name}
                        </Link>
                        <span className="block text-xs text-muted">{a.email}</span>
                      </td>
                      <td className={cn(t.td, "text-ink-2")}>{a.externalId || "—"}</td>
                      <td className={cn(t.td, "text-right tabular")}>{a.attemptNumber}</td>
                      <td className={cn(t.td, "text-right font-display text-base font-semibold tabular")}>{pct(a.score)}</td>
                      <td className={t.td}>
                        <span className="flex flex-wrap items-center gap-1">
                          <ResultBadge passed={a.passed} />
                          {a.submitReason === "time" && <Badge tone="warn">Time ran out</Badge>}
                          {a.submitReason === "tab_switch" && <Badge tone="fail">Submitted for leaving</Badge>}
                          {a.flagged && <FlagBadge tabSwitches={a.tabSwitches} penalty={a.penalty} compact />}
                        </span>
                      </td>
                      <td className={cn(t.td, "text-right tabular")}>{formatDuration(a.durationSeconds)}</td>
                      <td className={cn(t.td, "whitespace-nowrap text-ink-2")}>{formatDate(a.submittedAt, { time: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
