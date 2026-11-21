import Link from "next/link";
import connectDB from "@/lib/db";
import { listPublicQuizzes } from "@/lib/services/quizzes";
import { Badge, Button, EmptyState } from "@/components/ui";
import Icon from "@/components/shell/icons";
import { cn, plural } from "@/lib/format";
import { openGraph, twitter } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" ? sp.category.slice(0, 60) : "";
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);
  const hasSearch = typeof sp.q === "string" && sp.q.trim();

  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const canonical = `/explore${params.size ? `?${params}` : ""}`;

  const title = category ? `${category} quizzes: free online practice tests` : "Free online quizzes and practice tests";
  const description = category
    ? `Free ${category} quizzes with instant scores and answer explanations. Practise online and see how you rank.`
    : "Practise with free online quizzes on any subject. Timed tests, instant scores and answer explanations.";

  return {
    title: page > 1 ? `${title} (page ${page})` : title,
    description,
    alternates: { canonical },
    openGraph: openGraph({ title, description, url: canonical }),
    twitter: twitter({ title, description }),
    // Internal search results are thin, near-duplicate pages: let crawlers follow links but not index them
    robots: hasSearch ? { index: false, follow: true } : undefined,
  };
}

function hrefWith(params, changes) {
  const sp = new URLSearchParams();
  const merged = { ...params, ...changes };
  for (const [k, v] of Object.entries(merged)) if (v) sp.set(k, String(v));
  const s = sp.toString();
  return `/explore${s ? `?${s}` : ""}`;
}

export default async function ExplorePage({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const category = typeof sp.category === "string" ? sp.category.slice(0, 60) : "";
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);

  await connectDB();
  const data = await listPublicQuizzes({ search: q, category, page });
  const current = { q, category };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <h1 className="text-[32px] font-bold sm:text-[40px]">Public library</h1>
        <p className="mt-2 text-ink-2">
          Free quizzes shared by teachers, trainers and learners. Sign in to take one and see how you compare.
        </p>
      </header>

      <form action="/explore" method="GET" role="search" className="mt-6 flex max-w-xl gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        <label htmlFor="explore-q" className="sr-only">Search quizzes</label>
        <div className="relative flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            id="explore-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search by title, subject or topic"
            className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-card pr-3 pl-9 text-[15px] placeholder:text-muted/70 focus:border-brand focus:ring-3 focus:ring-brand/15 focus:outline-none"
          />
        </div>
        <Button type="submit" size="lg" className="h-11">Search</Button>
      </form>

      {data.categories.length > 0 && (
        <nav aria-label="Categories" className="mt-5 flex flex-wrap gap-2">
          <Chip href={hrefWith(current, { category: "", page: "" })} active={!category}>All subjects</Chip>
          {data.categories.map((c) => (
            <Chip key={c} href={hrefWith(current, { category: c, page: "" })} active={category === c}>
              {c}
            </Chip>
          ))}
        </nav>
      )}

      <p className="mt-6 text-sm text-muted" aria-live="polite">
        {plural(data.total, "quiz", "quizzes")}
        {q ? ` matching “${q}”` : ""}
        {category ? ` in ${category}` : ""}
      </p>

      {data.items.length ? (
        <ul className="mt-3 grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((quiz) => (
            <li key={quiz.id} className="bg-card">
              <Link href={`/take/${quiz.id}`} className="group flex h-full flex-col p-5 hover:bg-paper/60">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold leading-snug group-hover:text-brand">{quiz.title}</h2>
                  {quiz.category && <Badge>{quiz.category}</Badge>}
                </div>
                {quiz.description && <p className="mt-1.5 line-clamp-2 text-sm text-ink-2">{quiz.description}</p>}
                <dl className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-[13px] text-muted">
                  <div><dt className="sr-only">Questions</dt><dd>{plural(quiz.questionCount, "question")}</dd></div>
                  {quiz.timeLimitMinutes > 0 && (
                    <div className="flex items-center gap-1"><dt className="sr-only">Time limit</dt><Icon name="clock" className="size-3.5" /><dd>{quiz.timeLimitMinutes} min</dd></div>
                  )}
                  <div><dt className="sr-only">Taken</dt><dd>{plural(quiz.attempts, "attempt")}</dd></div>
                  <div><dt className="sr-only">Author</dt><dd>by {quiz.author}</dd></div>
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          className="mt-3"
          title={q || category ? "Nothing matches that search" : "The library is empty for now"}
          action={
            q || category ? (
              <Button variant="secondary" href="/explore">Clear search</Button>
            ) : (
              <Button href="/register">Create the first quiz</Button>
            )
          }
        >
          {q || category ? "Try a broader word, or browse all subjects." : "Public quizzes people share will appear here."}
        </EmptyState>
      )}

      {data.pageCount > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-3">
          <Button variant="secondary" href={hrefWith(current, { page: page - 1 })} disabled={page <= 1}>
            Previous page
          </Button>
          <span className="text-sm text-muted tabular">
            Page {page} of {data.pageCount}
          </span>
          <Button variant="secondary" href={hrefWith(current, { page: page + 1 })} disabled={page >= data.pageCount}>
            Next page
          </Button>
        </nav>
      )}
    </div>
  );
}

function Chip({ href, active, children }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
        active ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-2 hover:border-ink-2 hover:text-ink"
      )}
    >
      {children}
    </Link>
  );
}
