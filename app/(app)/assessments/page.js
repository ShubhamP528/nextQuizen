import Link from "next/link";
import { ctxCan, pageUser } from "@/lib/context";
import { listAssignedQuizzes, listManagedQuizzes } from "@/lib/services/quizzes";
import { Badge, Button, Card, EmptyState, PageHeader, tableClasses as t } from "@/components/ui";
import Tabs from "@/components/ui/Tabs";
import Icon from "@/components/shell/icons";
import { StatusBadge, audienceLabel } from "@/components/assessments/labels";
import { cn, formatDate, pct, plural, timeAgo } from "@/lib/format";

export const metadata = { title: "Quizzes" };

export default async function AssessmentsPage({ searchParams }) {
  const ctx = await pageUser();
  const sp = await searchParams;

  if (ctx.org && !ctxCan(ctx, "assessment:create")) {
    return <LearnerView ctx={ctx} />;
  }
  return <AuthorView ctx={ctx} sp={sp} />;
}

// ---------------------------------------------------------------- authors

async function AuthorView({ ctx, sp }) {
  const terms = ctx.terms;
  const noun = ctx.org ? terms.assessment.toLowerCase() : "quiz";
  const nouns = ctx.org ? terms.assessments : "quizzes";
  const isAdmin = !!ctx.org && ctxCan(ctx, "assessment:manage-any");
  const archived = sp.status === "archived";
  const scope = isAdmin && (sp.scope === "org" || archived) ? "org" : "mine";

  const items = await listManagedQuizzes(ctx, { scope, status: archived ? "archived" : undefined });

  const tabs = [{ label: "Created by me", href: "/assessments" }];
  if (isAdmin) tabs.push({ label: "Everyone's", href: "/assessments?scope=org" });
  tabs.push({ label: "Archived", href: "/assessments?status=archived" });

  return (
    <>
      <PageHeader
        title={ctx.org ? terms.assessments : "My quizzes"}
        description={
          ctx.org
            ? `Create ${nouns.toLowerCase()}, assign them, and follow the results.`
            : "Quizzes in your personal space. Share them by link or publish them to the public library."
        }
        actions={
          <Button href="/assessments/new">
            <Icon name="plus" className="size-4" /> New {noun}
          </Button>
        }
      />

      <Tabs items={tabs} className="mb-5" />

      {items.length === 0 ? (
        <EmptyState
          title={archived ? "Nothing archived" : `No ${nouns.toLowerCase()} yet`}
          action={!archived && <Button href="/assessments/new">Create your first {noun}</Button>}
        >
          {archived
            ? `Archived ${nouns.toLowerCase()} keep their results but can't be started. Archive one from its overview page.`
            : "Write questions yourself, or describe a topic and let AI draft them for you to review."}
        </EmptyState>
      ) : (
        <Card pad={false}>
          {/* Phones: one tappable row per quiz */}
          <ul className="divide-y divide-line sm:hidden">
            {items.map((q) => (
              <li key={q.id}>
                <Link href={`/assessments/${q.id}`} className="block px-4 py-3.5 active:bg-paper">
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug">{q.title}</span>
                      <span className="mt-0.5 block text-[13px] text-muted">
                        {audienceLabel(q.visibility, terms, null)}
                        {q.dueAt ? `, due ${formatDate(q.dueAt, { time: true })}` : ""}
                      </span>
                    </span>
                    <StatusBadge status={q.status} />
                  </span>
                  <span className="mt-2 flex gap-4 text-[13px] text-ink-2 tabular">
                    <span>{plural(q.questionCount, "question")}</span>
                    <span>{plural(q.participants, "person", "people")}</span>
                    <span>Avg {q.averageScore === null ? "—" : pct(q.averageScore)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className={cn(t.wrap, "hidden sm:block")}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th className={t.th}>Title</th>
                  <th className={t.th}>Status</th>
                  <th className={t.th}>Audience</th>
                  <th className={cn(t.th, "text-right")}>Questions</th>
                  <th className={cn(t.th, "text-right")}>People</th>
                  <th className={cn(t.th, "text-right")}>Average</th>
                  <th className={t.th}>Updated</th>
                </tr>
              </thead>
              <tbody>
                {items.map((q) => (
                  <tr key={q.id} className={t.row}>
                    <td className={cn(t.td, "max-w-xs")}>
                      <Link href={`/assessments/${q.id}`} className="font-semibold hover:text-brand hover:underline">
                        {q.title}
                      </Link>
                      {(q.category || (scope === "org" && q.author)) && (
                        <span className="block truncate text-xs text-muted">
                          {[q.category, scope === "org" && q.author ? `by ${q.author}` : null].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </td>
                    <td className={t.td}>
                      <StatusBadge status={q.status} />
                    </td>
                    <td className={t.td}>
                      <span className="block text-ink-2">{audienceLabel(q.visibility, terms, null)}</span>
                      {q.dueAt && <span className="block text-xs text-muted">Due {formatDate(q.dueAt, { time: true })}</span>}
                    </td>
                    <td className={cn(t.td, "text-right tabular")}>{q.questionCount}</td>
                    <td className={cn(t.td, "text-right tabular")}>{q.participants}</td>
                    <td className={cn(t.td, "text-right font-semibold tabular")}>{q.averageScore === null ? "—" : pct(q.averageScore)}</td>
                    <td className={cn(t.td, "whitespace-nowrap text-ink-2")}>{timeAgo(q.updatedAt)}</td>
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

// ---------------------------------------------------------------- learners

const SECTIONS = [
  { key: "todo", title: "To do", states: ["in_progress", "todo"] },
  { key: "done", title: "Done", states: ["done"] },
  { key: "later", title: "Missed or not open yet", states: ["missed", "upcoming"] },
];

const STATE_BADGE = {
  todo: <Badge tone="brand">To do</Badge>,
  in_progress: <Badge tone="warn">In progress</Badge>,
  done: <Badge tone="pass">Done</Badge>,
  missed: <Badge tone="fail">Missed</Badge>,
  upcoming: <Badge>Opens later</Badge>,
};

async function LearnerView({ ctx }) {
  const terms = ctx.terms;
  const items = await listAssignedQuizzes(ctx);

  return (
    <>
      <PageHeader
        title={`My ${terms.assessments.toLowerCase()}`}
        description={`Everything assigned to you in ${ctx.org.name}.`}
        actions={
          <Button variant="secondary" href="/results">
            My results
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState title={`No ${terms.assessments.toLowerCase()} yet`} action={<Button href="/explore">Explore public quizzes</Button>}>
          When a {terms.instructor.toLowerCase()} assigns one to you, it shows up here.
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {SECTIONS.map((section) => {
            const list = items
              .filter((q) => section.states.includes(q.state))
              // In-progress first, then by due date
              .sort((a, b) => (a.state === "in_progress" ? -1 : 0) - (b.state === "in_progress" ? -1 : 0));
            if (!list.length) return null;
            return (
              <section key={section.key} aria-labelledby={`sec-${section.key}`}>
                <h2 id={`sec-${section.key}`} className="mb-3 flex items-baseline gap-2 text-xl font-semibold">
                  {section.title}
                  <span className="text-sm font-normal text-muted tabular">{list.length}</span>
                </h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {list.map((q) => (
                    <LearnerCard key={q.id} q={q} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

function LearnerCard({ q }) {
  const meta = [
    plural(q.questionCount, "question"),
    q.settings?.timeLimitMinutes ? `${q.settings.timeLimitMinutes} min` : "untimed",
    q.settings?.maxAttempts ? `${plural(q.settings.maxAttempts, "attempt")} allowed` : null,
  ].filter(Boolean);

  const closed = q.dueAt && new Date(q.dueAt) < new Date();
  const canRetry = q.state === "done" && q.attemptsLeft !== 0 && !closed;

  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold leading-snug">{q.title}</h3>
        {STATE_BADGE[q.state]}
      </div>
      <p className="mt-1 text-sm text-muted">{meta.join(", ")}</p>
      {q.dueAt && (
        <p className={cn("mt-1 text-sm", q.state === "missed" ? "text-pen" : "text-ink-2")}>
          {closed ? "Closed" : "Due"} {formatDate(q.dueAt, { time: true })}
        </p>
      )}
      {q.state === "upcoming" && q.availableFrom && (
        <p className="mt-1 text-sm text-ink-2">Opens {formatDate(q.availableFrom, { time: true })}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        {q.bestScore !== null ? (
          <span className="text-sm text-ink-2">
            Best <span className="font-semibold text-ink tabular">{pct(q.bestScore)}</span>
            {q.attemptsLeft !== null && q.state === "done" && <span className="text-muted">, {q.attemptsLeft} left</span>}
          </span>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          {q.state === "done" && (
            <Button size="sm" variant="ghost" href="/results">
              See results
            </Button>
          )}
          {(q.state === "todo" || q.state === "in_progress") && (
            <Button size="sm" href={`/take/${q.id}`}>
              {q.state === "in_progress" ? "Resume" : "Start"}
            </Button>
          )}
          {canRetry && (
            <Button size="sm" variant="secondary" href={`/take/${q.id}`}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
