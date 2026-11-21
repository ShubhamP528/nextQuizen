import Link from "next/link";
import { Button } from "@/components/ui";
import SampleQuestion from "@/components/marketing/SampleQuestion";
import { JsonLd, SITE_DESCRIPTION, openGraph, organizationLd, softwareLd, twitter, websiteLd } from "@/lib/seo";

export const metadata = {
  title: { absolute: "Quizen: online test maker for schools, colleges and companies" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: openGraph({ url: "/", title: "Quizen: online tests for schools, colleges and companies", description: SITE_DESCRIPTION }),
  twitter: twitter({ title: "Quizen: online tests for schools, colleges and companies", description: SITE_DESCRIPTION }),
};

const AUDIENCE_LINKS = {
  Schools: "Online tests for schools",
  Colleges: "Online exams for colleges",
  Companies: "Employee assessments",
};

const AUDIENCES = [
  {
    name: "Schools",
    lead: "Weekly class tests without the photocopier.",
    points: [
      "Group students into classes and assign a test to a whole class in one step",
      "Students join with a short class code, no email setup needed",
      "Answers are revealed after the due date, so nobody shares them early",
    ],
  },
  {
    name: "Colleges",
    lead: "Internal exams and practice sets for every batch.",
    points: [
      "Timed exams that submit themselves when the clock runs out",
      "Shuffle questions and options so neighbours don't see the same order",
      "Item analysis shows which questions the batch struggled with",
    ],
  },
  {
    name: "Companies",
    lead: "Appraisal checks, compliance and onboarding quizzes.",
    points: [
      "Assign by team, set a pass mark and an attempt limit",
      "See who hasn't finished yet before the review cycle closes",
      "Export results to CSV for HR records and appraisal sheets",
    ],
  },
];

const STEPS = [
  {
    title: "Set up your organization",
    body: "Pick school, college or company. Quizen uses your words: classes and students, batches and faculty, or teams and employees.",
  },
  {
    title: "Bring people in",
    body: "Share a join code, or invite people by email with their role and class or team already set.",
  },
  {
    title: "Write or generate a test",
    body: "Type questions in, or have AI draft them from a topic, then edit every question before it goes out.",
  },
  {
    title: "Assign, then read the results",
    body: "Choose who takes it and when it's due. Scores, pass rates and per-question analysis update as people submit.",
  },
];

const FEATURES = [
  ["Server-timed attempts", "The clock runs on our server, not the browser. Closing the tab doesn't pause it, and time-up submits automatically."],
  ["Autosave", "Every answer is saved as it's picked. A dropped connection or a flat battery doesn't lose work."],
  ["Graded on the server", "Correct answers never reach the test-taker's browser, so they can't be read from the page source."],
  ["Pass marks and attempt limits", "Set a pass percentage, cap attempts, and keep each person's best score."],
  ["Item analysis", "See how many people got each question right and which wrong option they picked most."],
  ["CSV export", "Download every submission with names, IDs, scores, time taken and pass or fail."],
  ["AI drafts", "Describe a topic and difficulty and get a first draft of questions with explanations to review."],
  ["Roles that fit", "Owners, admins, teachers or assessors, and test-takers, each with exactly the access they need."],
];

export default function LandingPage() {
  return (
    <>
      <JsonLd data={organizationLd()} />
      <JsonLd data={websiteLd()} />
      <JsonLd data={softwareLd()} />
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14 lg:pt-20 lg:pb-24">
        <div>
          <h1 className="text-[40px] font-bold leading-[1.05] sm:text-[56px]">
            Tests your people can take anywhere. Results you can <span className="highlight animate-mark">act on</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">
            Quizen runs timed online tests for schools, colleges and companies. Assign them to a class or a team, and see
            who passed, who&apos;s still pending and which questions tripped everyone up.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/register" size="lg">Create a free account</Button>
            <Button href="/explore" size="lg" variant="secondary">Try a public quiz</Button>
          </div>
          <p className="mt-4 text-sm text-muted">No card needed. Set up an organization in under two minutes.</p>
        </div>

        <SampleQuestion />
      </section>

      {/* Audiences */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">One platform, in the language of your organization</h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {AUDIENCES.map((a) => (
              <div key={a.name} className="border-t-2 border-ink pt-5">
                <h3 className="text-xl font-semibold">{a.name}</h3>
                <p className="mt-1 text-ink-2">{a.lead}</p>
                <ul className="mt-4 space-y-2.5 text-[15px]">
                  {a.points.map((p) => (
                    <li key={p} className="flex gap-3">
                      <span aria-hidden className="mt-[7px] size-2.5 shrink-0 rounded-full border-[1.5px] border-ink bg-ink" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                {/* Descriptive anchor text helps search engines understand the target page */}
                <Link href={`/for/${a.name.toLowerCase()}`} className="mt-5 inline-block text-sm font-semibold text-brand hover:underline">
                  {AUDIENCE_LINKS[a.name]}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — a real sequence, so it's numbered */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">From sign-up to first results</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="flex size-10 items-center justify-center rounded-full border-[1.5px] border-ink font-display text-base font-semibold">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-[15px] text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Built for tests that count</h2>
          <p className="mt-3 max-w-2xl text-white/70">
            Quizen isn&apos;t a party-game quiz. These are the details that matter when a score goes on a report card or
            an appraisal.
          </p>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(([title, body]) => (
              <div key={title}>
                <dt className="font-display text-lg font-semibold">{title}</dt>
                <dd className="mt-1.5 text-[15px] text-white/70">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col gap-6 rounded-[var(--radius-panel)] border border-line-strong bg-card p-6 sm:p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Run your first test this week</h2>
            <p className="mt-2 max-w-xl text-ink-2">
              Create your organization, share the join code, and assign a test. It takes about as long as making tea.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href="/register" size="lg">Create a free account</Button>
            <Button href="/login" size="lg" variant="secondary">Sign in</Button>
          </div>
        </div>
      </section>
    </>
  );
}
