/**
 * Shared SEO constants and helpers.
 * SITE_URL must be the real production origin (set APP_URL), otherwise
 * canonical URLs, the sitemap and social cards point at the wrong host.
 */
export const SITE_URL = (process.env.APP_URL || "https://next-quizen.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "Quizen";
export const SITE_TAGLINE = "Online tests for schools, colleges and companies";
export const SITE_DESCRIPTION =
  "Create timed online tests, assign them to classes or teams, and see who passed. Auto-graded, with answer review, question analysis and CSV export. Free to start.";

const DEFAULT_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` };

/**
 * Next.js replaces (doesn't merge) `openGraph`/`twitter` when a page sets them,
 * which silently drops the share image and site name. Pages build theirs with
 * these helpers so the defaults always survive.
 */
export function openGraph(overrides = {}, { image = true } = {}) {
  return {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
    ...(image ? { images: [DEFAULT_IMAGE] } : {}),
    ...overrides,
  };
}

export function twitter(overrides = {}, { image = true } = {}) {
  return { card: "summary_large_image", ...(image ? { images: [DEFAULT_IMAGE.url] } : {}), ...overrides };
}

export const absoluteUrl =(path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** Renders schema.org JSON-LD. `<` is escaped so content can't break out of the script tag. */
export function JsonLd({ data }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: absoluteUrl("/android-chrome-512x512.png"),
});

export const websiteLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { "@id": `${SITE_URL}/#organization` },
  // Lets Google show a search box for the site in results
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/explore?q={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
});

export const softwareLd = () => ({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web browser",
  description: SITE_DESCRIPTION,
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
});

export const breadcrumbLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: absoluteUrl(item.path),
  })),
});

export const faqLd = (faqs) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});
