import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui";
import Icon from "@/components/shell/icons";
import { AUDIENCES, audienceBySlug } from "@/lib/audiences";
import { JsonLd, breadcrumbLd, faqLd, openGraph, softwareLd, twitter } from "@/lib/seo";

// Pre-rendered at build time: fast, fully crawlable HTML
export const dynamicParams = false;
export function generateStaticParams() {
  return AUDIENCES.map((a) => ({ audience: a.slug }));
}

export async function generateMetadata({ params }) {
  const a = audienceBySlug((await params).audience);
  if (!a) return {};
  return {
    title: { absolute: `${a.metaTitle} | Quizen` },
    description: a.description,
    keywords: a.keywords,
    alternates: { canonical: `/for/${a.slug}` },
    openGraph: openGraph({ title: a.metaTitle, description: a.description, url: `/for/${a.slug}` }),
    twitter: twitter({ title: a.metaTitle, description: a.description }),
  };
}

export default async function AudiencePage({ params }) {
  const a = audienceBySlug((await params).audience);
  if (!a) notFound();
  const others = AUDIENCES.filter((x) => x.slug !== a.slug);

  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: a.title, path: `/for/${a.slug}` }])} />
      <JsonLd data={faqLd(a.faqs)} />
      <JsonLd data={{ ...softwareLd(), audience: { "@type": "Audience", audienceType: a.name } }} />

      <section className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
            <Link href="/" className="hover:text-ink">Home</Link>
            <span aria-hidden className="mx-2">/</span>
            <span className="text-ink-2">{a.title}</span>
          </nav>
          <p className="font-semibold text-brand">{a.title}</p>
          <h1 className="mt-3 max-w-3xl text-[36px] font-bold leading-[1.05] sm:text-[52px]">{a.h1}</h1>
          <p className="mt-5 max-w-2xl text-lg text-ink-2">{a.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/register" size="lg">Create a free account</Button>
            <Button href="/explore" size="lg" variant="secondary">Try a public quiz</Button>
          </div>
        </div>
      </section>

      <section className="bg-card">
        <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-4 py-14 sm:px-6 md:grid-cols-2">
          {a.problems.map((p) => (
            <div key={p.title} className="border-t-2 border-ink pt-5">
              <h2 className="text-xl font-semibold">{p.title}</h2>
              <p className="mt-2 text-ink-2">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
          <h2 className="text-[28px] font-bold sm:text-[34px]">Also included</h2>
          <ul className="space-y-3">
            {a.features.map((f) => (
              <li key={f} className="flex gap-3 text-ink-2">
                <Icon name="check" className="mt-0.5 size-5 shrink-0 text-pass" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <h2 className="text-[28px] font-bold sm:text-[34px]">Questions people ask</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {a.faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  <h3 className="text-base font-semibold">{f.q}</h3>
                  <Icon name="chevron" className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Set up your {a.name === "Companies" ? "company" : a.name.slice(0, -1).toLowerCase()} today</h2>
            <p className="mt-1 text-ink-2">Free to start. Your first test can be live in ten minutes.</p>
          </div>
          <Button href="/register" size="lg">Create a free account</Button>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <p className="text-sm text-muted">
            Quizen also works for{" "}
            {others.map((o, i) => (
              <span key={o.slug}>
                <Link href={`/for/${o.slug}`} className="font-semibold text-brand hover:underline">{o.name.toLowerCase()}</Link>
                {i < others.length - 1 ? " and " : "."}
              </span>
            ))}
          </p>
        </div>
      </section>
    </>
  );
}
