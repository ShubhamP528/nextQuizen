import { test, expect } from "@playwright/test";
import { shot } from "./helpers.mjs";

/**
 * Technical SEO checks: crawl rules, sitemap, canonical URLs, structured data,
 * social cards, and that private pages stay out of the index.
 */
test.describe.configure({ mode: "serial" });

const BASE = process.env.E2E_BASE || "http://localhost:3200";
let quizId;

/** Every JSON-LD block on the page, parsed (fails the test if any is invalid JSON). */
async function jsonLd(page) {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.map((b) => JSON.parse(b));
}
const meta = (page, sel) => page.locator(sel).first().getAttribute("content");
const canonical = (page) => page.locator('link[rel="canonical"]').getAttribute("href");

test("setup: a public quiz exists", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const reg = await page.request.post("/api/auth/register", {
    data: { name: "Seo Author", email: "author@example.com", password: "long-enough-pw" },
  });
  expect(reg.ok()).toBe(true);
  const res = await page.request.post("/api/quizzes", {
    data: {
      title: "Photosynthesis basics",
      description: "How plants turn light into food.",
      category: "Science",
      visibility: "public",
      questions: [
        { question: "What gas do plants absorb?", options: ["Oxygen", "Carbon dioxide"], answer: "Carbon dioxide", explanation: "SECRET-EXPLANATION" },
      ],
    },
  });
  expect(res.status()).toBe(201);
  quizId = (await res.json()).quiz.id;
  await context.close();
});

test("robots.txt blocks private areas and points to the sitemap", async ({ request }) => {
  const res = await request.get("/robots.txt");
  expect(res.ok()).toBe(true);
  const txt = await res.text();
  for (const path of ["/api/", "/dashboard", "/assessments", "/results", "/settings", "/invite/"]) {
    expect(txt).toContain(`Disallow: ${path}`);
  }
  expect(txt).toContain("Allow: /for/");
  expect(txt).toContain(`Sitemap: ${BASE}/sitemap.xml`);
});

test("sitemap lists the public pages and nothing private", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  expect(res.ok()).toBe(true);
  expect(res.headers()["content-type"]).toContain("xml");
  const xml = await res.text();
  for (const path of ["/", "/for/schools", "/for/colleges", "/for/companies", "/explore"]) {
    expect(xml).toContain(`<loc>${BASE}${path}</loc>`);
  }
  expect(xml).not.toMatch(/\/dashboard|\/assessments|\/results|\/api\//);
});

test("landing page: title, description, canonical, structured data, share image", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/online test maker for schools, colleges and companies/i);
  expect((await meta(page, 'meta[name="description"]')).length).toBeGreaterThan(80);
  expect(await canonical(page)).toBe(`${BASE}`);
  expect(await page.locator("h1").count()).toBe(1);

  const types = (await jsonLd(page)).map((d) => d["@type"]);
  expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite", "SoftwareApplication"]));

  const og = await meta(page, 'meta[property="og:image"]');
  expect(og).toContain("/opengraph-image");
  expect(await meta(page, 'meta[name="twitter:card"]')).toBe("summary_large_image");
  const img = await request.get(og.replace(/^https?:\/\/[^/]+/, ""));
  expect(img.headers()["content-type"]).toBe("image/png");

  // Audience pages are linked with descriptive anchor text
  await expect(page.getByRole("link", { name: "Online tests for schools" })).toHaveAttribute("href", "/for/schools");
});

test("audience pages target their searches and carry FAQ data", async ({ page }) => {
  for (const [slug, phrase] of [["schools", /online test maker for schools/i], ["colleges", /online exam software for colleges/i], ["companies", /employee assessment software/i]]) {
    await page.goto(`/for/${slug}`);
    await expect(page).toHaveTitle(phrase);
    expect(await canonical(page)).toBe(`${BASE}/for/${slug}`);
    expect(await page.locator("h1").count()).toBe(1);
    const data = await jsonLd(page);
    const faq = data.find((d) => d["@type"] === "FAQPage");
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(3);
    expect(data.some((d) => d["@type"] === "BreadcrumbList")).toBe(true);
  }
  await page.goto("/for/schools");
  await shot(page, "20-for-schools");
  await page.goto("/opengraph-image");
  await shot(page, "21-og-site");
  await page.goto(`/take/${quizId}/opengraph-image`);
  await shot(page, "22-og-quiz");
  expect((await page.request.get("/for/hospitals")).status()).toBe(404);
});

test("public quiz page: indexable, rich title, Quiz schema, own share card, no answers leaked", async ({ page, request }) => {
  await page.goto(`/take/${quizId}`);
  await expect(page).toHaveTitle(/Photosynthesis basics \(Science quiz\)/);
  expect(await canonical(page)).toBe(`${BASE}/take/${quizId}`);
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).not.toContain("noindex");

  const data = await jsonLd(page);
  const quiz = data.find((d) => d["@type"] === "Quiz");
  expect(quiz.name).toBe("Photosynthesis basics");
  expect(quiz.numberOfQuestions).toBe(1);
  expect(data.find((d) => d["@type"] === "BreadcrumbList").itemListElement).toHaveLength(4);

  const html = await page.content();
  expect(html).not.toContain("SECRET-EXPLANATION");
  expect(html).not.toMatch(/"answer"\s*:/);

  const og = await meta(page, 'meta[property="og:image"]');
  expect(og).toContain(`/take/${quizId}/opengraph-image`);
  const img = await request.get(og.replace(/^https?:\/\/[^/]+/, ""));
  expect(img.headers()["content-type"]).toBe("image/png");
});

test("explore: category pages are indexable, search results are not", async ({ page }) => {
  await page.goto("/explore?category=Science");
  await expect(page).toHaveTitle(/Science quizzes/);
  expect(await canonical(page)).toBe(`${BASE}/explore?category=Science`);

  await page.goto("/explore?q=plants");
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
});

test("private and utility pages are noindex", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.request.post("/api/auth/login", { data: { email: "author@example.com", password: "long-enough-pw" } });
  for (const path of ["/dashboard", "/assessments", "/results", "/account"]) {
    await page.goto(path);
    expect(await page.locator('meta[name="robots"]').getAttribute("content"), path).toContain("noindex");
  }
  await context.close();

  const anon = await browser.newPage();
  for (const path of ["/login", "/forgot-password", `/take/${quizId}/leaderboard`]) {
    await anon.goto(path);
    expect(await anon.locator('meta[name="robots"]').getAttribute("content"), path).toContain("noindex");
  }
  await anon.close();
});
