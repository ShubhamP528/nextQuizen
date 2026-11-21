import Link from "next/link";
import { pageUser, ctxCan } from "@/lib/context";
import { getLearnerStats, getOrgOverview } from "@/lib/services/analytics";
import { listAssignedQuizzes } from "@/lib/services/quizzes";
import { listMyAttempts } from "@/lib/services/attempts";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, ResultBadge, StatTile } from "@/components/ui";
import Icon from "@/components/shell/icons";
import ActivityChart from "@/components/dashboard/ActivityChart";
import { formatDate, plural, pct, timeAgo } from "@/lib/format";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const ctx = await pageUser();
  const firstName = ctx.user.name.split(" ")[0];

  if (ctx.org && ctxCan(ctx, "assessment:create")) {
    return <StaffDashboard ctx={ctx} firstName={firstName} />;
  }
  return <LearnerDashboard ctx={ctx} firstName={firstName} />;
}

async function StaffDashboard({ ctx, firstName }) {
  const t = ctx.terms;
  const o = await getOrgOverview(ctx);
  const isAdmin = ctxCan(ctx, "members:manage");

  return (
    <>
      <PageHeader
        title={`Good to see you, ${firstName}`}
        description={`${ctx.org.name} at a glance${isAdmin ? "" : ` — your ${t.assessments.toLowerCase()} only`}.`}
        actions={
          <>
            {isAdmin && (
              <Button variant="secondary" href="/people">
                Invite {t.members.toLowerCase()}
              </Button>
            )}
            <Button href="/assessments/new">
              <Icon name="plus" className="size-4" /> New {t.assessment.toLowerCase()}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={t.members} value={o.learners} detail={`${o.staff} staff, ${plural(o.groups, t.group.toLowerCase(), t.groups.toLowerCase())}`} />
        <StatTile label={`Live ${t.assessments.toLowerCase()}`} value={o.published} detail={o.drafts ? `${o.drafts} in draft` : "No drafts"} />
        <StatTile label="Submissions, 30 days" value={o.attempts30d} />
        <StatTile
          label="Pass rate, 30 days"
          value={pct(o.passRate30d)}
          detail={o.averageScore30d !== null ? `Average score ${pct(o.averageScore30d)}` : "No submissions yet"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Submissions" description="Last 14 days" />
          <ActivityChart data={o.activity} />
        </Card>

        <Card>
          <CardHeader title="Due soon" />
          {o.upcoming.length ? (
            <ul className="divide-y divide-line">
              {o.upcoming.map((q) => (
                <li key={q.id}>
                  <Link href={`/assessments/${q.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand">
                    <span className="truncate font-medium">{q.title}</span>
                    <span className="shrink-0 text-sm text-muted">{formatDate(q.dueAt, { time: true })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing has a due date in the future. Set one when you assign a {t.assessment.toLowerCase()}.</p>
          )}
        </Card>
      </div>

      <Card className="mt-6" pad={false}>
        <div className="p-5 pb-0 sm:p-6 sm:pb-0">
          <CardHeader title="Latest submissions" />
        </div>
        {o.recent.length ? (
          <ul className="divide-y divide-line">
            {o.recent.map((a) => (
              <li key={a.id}>
                <Link href={`/results/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-paper sm:px-6">
                  <span className="min-w-0 basis-full sm:basis-auto sm:flex-1">
                    <span className="font-semibold">{a.name}</span>
                    <span className="text-muted"> submitted </span>
                    <span className="font-medium">{a.quizTitle}</span>
                  </span>
                  <span className="font-display text-lg font-semibold tabular">{pct(a.score)}</span>
                  <ResultBadge passed={a.passed} />
                  <span className="ml-auto text-sm text-muted sm:ml-0 sm:w-24 sm:text-right">{timeAgo(a.submittedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5 pt-0 sm:p-6 sm:pt-0">
            <EmptyState title="No submissions yet">
              Once someone finishes a {t.assessment.toLowerCase()}, their score shows up here.
            </EmptyState>
          </div>
        )}
      </Card>
    </>
  );
}

const STATE_BADGE = {
  todo: <Badge tone="brand">To do</Badge>,
  in_progress: <Badge tone="warn">In progress</Badge>,
  done: <Badge tone="pass">Done</Badge>,
  missed: <Badge tone="fail">Missed</Badge>,
  upcoming: <Badge>Opens later</Badge>,
};

async function LearnerDashboard({ ctx, firstName }) {
  const t = ctx.terms;
  const [assigned, stats, recent] = await Promise.all([
    listAssignedQuizzes(ctx),
    getLearnerStats(ctx),
    listMyAttempts(ctx, { limit: 5 }),
  ]);
  const pending = assigned.filter((q) => q.state === "todo" || q.state === "in_progress");

  return (
    <>
      <PageHeader
        title={`Hi ${firstName}`}
        description={
          ctx.org
            ? pending.length
              ? `You have ${pending.length} ${pending.length === 1 ? t.assessment.toLowerCase() : t.assessments.toLowerCase()} waiting in ${ctx.org.name}.`
              : `You're all caught up in ${ctx.org.name}.`
            : "Your personal space. Build quizzes, practise with public ones, or join your school or company."
        }
        actions={
          !ctx.org && (
            <>
              <Button variant="secondary" href="/onboarding">Join an organization</Button>
              <Button href="/assessments/new"><Icon name="plus" className="size-4" /> New quiz</Button>
            </>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Completed" value={stats.attempts} detail={`${stats.quizzes} different ${stats.quizzes === 1 ? "quiz" : "quizzes"}`} />
        <StatTile label="Average score" value={pct(stats.averageScore)} />
        <StatTile label="Pass rate" value={pct(stats.passRate)} />
        <StatTile label="Waiting for you" value={pending.length} />
      </div>

      {ctx.org && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">Assigned to you</h2>
          {assigned.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {assigned.slice(0, 6).map((q) => (
                <Card key={q.id} className="flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold leading-snug">{q.title}</h3>
                    {STATE_BADGE[q.state]}
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {q.questionCount} questions
                    {q.settings?.timeLimitMinutes ? `, ${q.settings.timeLimitMinutes} min` : ""}
                    {q.dueAt ? `, due ${formatDate(q.dueAt, { time: true })}` : ""}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    {q.bestScore !== null ? <span className="text-sm text-ink-2">Best {pct(q.bestScore)}</span> : <span />}
                    {(q.state === "todo" || q.state === "in_progress" || (q.state === "done" && q.attemptsLeft !== 0)) && (
                      <Button size="sm" variant={q.state === "done" ? "secondary" : "primary"} href={`/take/${q.id}`}>
                        {q.state === "in_progress" ? "Resume" : q.state === "done" ? "Try again" : "Start"}
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState title={`No ${t.assessments.toLowerCase()} yet`}>
              When a {t.instructor.toLowerCase()} assigns one to you, it appears here.
            </EmptyState>
          )}
        </section>
      )}

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Recent results</h2>
          {recent.length > 0 && <Link href="/results" className="text-sm font-semibold text-brand hover:underline">All results</Link>}
        </div>
        {recent.length ? (
          <Card pad={false}>
            <ul className="divide-y divide-line">
              {recent.map((a) => (
                <li key={a.id}>
                  <Link href={`/results/${a.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-paper">
                    <span className="min-w-0 flex-1 truncate font-medium">{a.quizTitle}</span>
                    <span className="font-display text-lg font-semibold tabular">{pct(a.score)}</span>
                    <ResultBadge passed={a.passed} />
                    <span className="hidden w-24 text-right text-sm text-muted sm:block">{timeAgo(a.submittedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <EmptyState title="You haven't taken anything yet" action={<Button href="/explore">Explore public quizzes</Button>}>
            Practise with quizzes from the public library while you wait.
          </EmptyState>
        )}
      </section>
    </>
  );
}
