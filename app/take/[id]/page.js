import Link from "next/link";
import { notFound } from "next/navigation";
import connectDB from "@/lib/db";
import { getContext } from "@/lib/context";
import { ApiError } from "@/lib/errors";
import { getStartInfo } from "@/lib/services/attempts";
import { getQuizOrThrow } from "@/lib/services/quizzes";
import { Badge, Button, Card } from "@/components/ui";
import Icon from "@/components/shell/icons";
import Player from "@/components/take/Player";
import { formatDate, pct, plural } from "@/lib/format";
import { JsonLd, SITE_URL, absoluteUrl, breadcrumbLd, openGraph, twitter } from "@/lib/seo";

/** schema.org Quiz + breadcrumb for public quizzes. Never includes answers. */
function QuizJsonLd({ quiz, id }) {
  const mins = quiz.settings?.timeLimitMinutes;
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Public library", path: "/explore" },
    ...(quiz.category ? [{ name: quiz.category, path: `/explore?category=${encodeURIComponent(quiz.category)}` }] : []),
    { name: quiz.title, path: `/take/${id}` },
  ];
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Quiz",
          name: quiz.title,
          description: quiz.description || undefined,
          url: absoluteUrl(`/take/${id}`),
          about: quiz.category ? { "@type": "Thing", name: quiz.category } : undefined,
          educationalUse: "assessment",
          learningResourceType: "Quiz",
          isAccessibleForFree: true,
          inLanguage: "en",
          numberOfQuestions: quiz.questions.length,
          timeRequired: mins ? `PT${mins}M` : undefined,
          dateCreated: quiz.createdAt,
          dateModified: quiz.updatedAt || quiz.createdAt,
          provider: { "@id": `${SITE_URL}/#organization` },
        }}
      />
      <JsonLd data={breadcrumbLd(crumbs)} />
    </>
  );
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    await connectDB();
    const quiz = await getQuizOrThrow(id);
    // Only public quizzes get indexable titles; everything else stays private
    if (quiz.visibility === "public" && quiz.status === "published") {
      const n = quiz.questions.length;
      const mins = quiz.settings?.timeLimitMinutes;
      const facts = `${n} question${n === 1 ? "" : "s"}${mins ? `, ${mins} minutes` : ""}. Free online quiz with instant score and answer review.`;
      const description = (quiz.description ? `${quiz.description.trim()} ${facts}` : `${quiz.title}: ${facts}`).slice(0, 160);
      const title = `${quiz.title}${quiz.category ? ` (${quiz.category} quiz)` : " quiz"}`;
      return {
        title,
        description,
        alternates: { canonical: `/take/${id}` },
        // The quiz's own share card (take/[id]/opengraph-image.js) supplies the image
        openGraph: openGraph({ type: "article", title, description, url: `/take/${id}` }, { image: false }),
        twitter: twitter({ title, description }, { image: false }),
      };
    }
  } catch {
    // fall through to the generic title
  }
  return { title: "Quiz", robots: { index: false, follow: false } };
}

export default async function TakePage({ params }) {
  const { id } = await params;
  await connectDB();
  const ctx = await getContext();

  let info;
  try {
    info = await getStartInfo(ctx, id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    if (e instanceof ApiError && e.status === 403) {
      return <NoAccess signedIn={!!ctx} id={id} />;
    }
    throw e;
  }

  const { quiz, access, attemptsUsed, attemptsLeft, hasInProgress, bestScore } = info;
  const settings = quiz.settings || {};
  const totalPoints = quiz.questions.reduce((s, q) => s + (q.points || 1), 0);
  const maxOptions = Math.min(8, Math.max(2, ...quiz.questions.map((q) => q.options.length)));
  const outOfAttempts = attemptsLeft === 0 && !hasInProgress;
  const canStart = !!ctx && access.canTake && !outOfAttempts;
  const startLabel = hasInProgress ? "Resume" : attemptsUsed ? `Start attempt ${attemptsUsed + 1}` : "Start";
  const showLeaderboard = settings.showLeaderboard !== false || access.canManage;

  const isPublic = quiz.visibility === "public" && quiz.status === "published";

  const details = (
    <>
      {isPublic && <QuizJsonLd quiz={quiz} id={id} />}
      <div className="flex flex-wrap items-center gap-2">
        {quiz.category && <Badge>{quiz.category}</Badge>}
        {quiz.status !== "published" && <Badge tone="warn">{quiz.status === "draft" ? "Draft preview" : "Archived"}</Badge>}
        {hasInProgress && <Badge tone="warn">In progress</Badge>}
      </div>
      <h1 className="mt-3 text-[28px] font-bold sm:text-[34px]">{quiz.title}</h1>
      {quiz.description && <p className="mt-2 max-w-prose whitespace-pre-line text-ink-2">{quiz.description}</p>}

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-control)] border border-line bg-line sm:grid-cols-3">
        <Detail label="Questions" value={quiz.questions.length} />
        <Detail label="Time limit" value={settings.timeLimitMinutes ? `${settings.timeLimitMinutes} min` : "None"} />
        <Detail label="Pass mark" value={pct(settings.passingScore ?? 60)} />
        <Detail label="Total points" value={totalPoints} />
        <Detail
          label="Attempts"
          value={
            attemptsLeft === null
              ? "Unlimited"
              : `${attemptsLeft} of ${settings.maxAttempts} left`
          }
        />
        <Detail label="Due" value={quiz.dueAt ? formatDate(quiz.dueAt, { time: true }) : "No due date"} />
      </dl>

      {bestScore !== null && (
        <p className="mt-4 text-sm text-ink-2">
          Your best score so far is <strong className="tabular">{pct(bestScore)}</strong>.
        </p>
      )}

      {access.blockedReason && (
        <p role="status" className="mt-5 rounded-[var(--radius-control)] border border-warn/30 bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {access.blockedReason}
          {quiz.availableFrom && quiz.availableFrom > new Date() ? `. It opens ${formatDate(quiz.availableFrom, { time: true })}.` : "."}
        </p>
      )}

      {canStart && (
        <ul className="mt-6 space-y-1.5 text-sm text-ink-2">
          <li className="flex gap-2">
            <Icon name="check" className="mt-0.5 size-4 shrink-0 text-pass" />
            Your answers save as you go. If you lose your connection, come back and continue where you stopped.
          </li>
          {settings.timeLimitMinutes > 0 && (
            <li className="flex gap-2">
              <Icon name="clock" className="mt-0.5 size-4 shrink-0 text-warn" />
              The timer starts when you press {startLabel.toLowerCase()} and keeps running if you leave. Your answers are submitted automatically when it runs out.
            </li>
          )}
          {settings.questionTimeSeconds > 0 ? (
            <li className="flex gap-2">
              <Icon name="clock" className="mt-0.5 size-4 shrink-0 text-warn" />
              Each question has {settings.questionTimeSeconds} seconds. Questions come one at a time, you can&apos;t go back, and when a question&apos;s time runs out the test moves on.
            </li>
          ) : (
            <li className="flex gap-2">
              <Icon name="check" className="mt-0.5 size-4 shrink-0 text-pass" />
              Use 1 to {maxOptions} or A to {String.fromCharCode(64 + maxOptions)} to pick an answer, and the left and right arrow keys to move between questions.
            </li>
          )}
        </ul>
      )}

      {canStart && settings.tabSwitchPolicy && settings.tabSwitchPolicy !== "off" && (
        <div role="note" className="mt-5 rounded-[var(--radius-control)] border border-warn/30 bg-warn-soft px-4 py-3 text-sm">
          <p className="font-semibold text-ink">Stay on this page until you submit</p>
          <p className="mt-0.5 text-ink-2">
            {settings.tabSwitchPolicy === "penalize"
              ? `Switching to another tab, window or app takes ${settings.tabSwitchPenalty}% off your score each time.`
              : settings.tabSwitchPolicy === "auto_submit"
                ? `If you switch to another tab, window or app ${settings.tabSwitchLimit} ${settings.tabSwitchLimit === 1 ? "time" : "times"}, your test is submitted automatically.`
                : "Switching to another tab, window or app is recorded and shown next to your result and on the leaderboard."}
          </p>
        </div>
      )}
    </>
  );

  if (canStart) {
    return (
      <Player quizId={String(quiz._id)} startLabel={startLabel} leaderboardHref={showLeaderboard ? `/take/${id}/leaderboard` : null}>
        {details}
      </Player>
    );
  }

  return (
    <Card className="mx-auto max-w-2xl sm:p-8">
      {details}
      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
        {!ctx ? (
          <>
            <Button size="lg" href={`/login?next=${encodeURIComponent(`/take/${id}`)}`}>
              Sign in to start
            </Button>
            <Button size="lg" variant="ghost" href={`/register?next=${encodeURIComponent(`/take/${id}`)}`}>
              Create an account
            </Button>
          </>
        ) : outOfAttempts ? (
          <>
            <p className="w-full text-sm text-ink-2">
              You&apos;ve used all {plural(settings.maxAttempts, "attempt")} for this quiz.
            </p>
            <Button href="/results">See your results</Button>
          </>
        ) : (
          <Button variant="secondary" href="/dashboard">
            Back to dashboard
          </Button>
        )}
        {showLeaderboard && (
          <Link href={`/take/${id}/leaderboard`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            <Icon name="trophy" className="size-4" />
            Leaderboard
          </Link>
        )}
      </div>
    </Card>
  );
}

function Detail({ label, value }) {
  return (
    <div className="bg-card px-4 py-3">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 font-display text-lg font-semibold tabular">{value}</dd>
    </div>
  );
}

function NoAccess({ signedIn, id }) {
  return (
    <Card className="mx-auto max-w-lg text-center sm:p-8">
      <h1 className="text-2xl font-bold">{signedIn ? "You don't have access to this quiz" : "Sign in to see this quiz"}</h1>
      <p className="mt-2 text-ink-2">
        {signedIn
          ? "It's only open to certain people. If you think you should have access, ask the person who shared it to assign it to you."
          : "This quiz is only open to members of an organization. Sign in with the account it was assigned to."}
      </p>
      <div className="mt-6 flex justify-center gap-2">
        {signedIn ? (
          <Button href="/dashboard">Back to dashboard</Button>
        ) : (
          <Button href={`/login?next=${encodeURIComponent(`/take/${id}`)}`}>Sign in</Button>
        )}
      </div>
    </Card>
  );
}
