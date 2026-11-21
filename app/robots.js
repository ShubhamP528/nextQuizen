import { SITE_URL } from "@/lib/seo";

/**
 * Served at /robots.txt. Private app areas are disallowed so crawl budget
 * goes to the landing pages, audience pages and the public quiz library.
 * (Private pages also send `noindex`, which is what actually keeps them out
 * of results; robots.txt only stops crawling.)
 */
export default function robots() {
  const isProd = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : process.env.NODE_ENV === "production";

  // Never let preview/staging deployments get indexed
  if (!isProd) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/for/", "/take/"],
        disallow: [
          "/api/",
          "/dashboard",
          "/assessments",
          "/results",
          "/people",
          "/groups",
          "/settings",
          "/account",
          "/onboarding",
          "/invite/",
          "/join/",
          "/reset-password",
          "/forgot-password",
          "/take/*/leaderboard",
          "/explore?*q=",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
