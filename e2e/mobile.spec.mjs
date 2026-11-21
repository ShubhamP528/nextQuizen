import { test, expect, devices } from "@playwright/test";
import { shot } from "./helpers.mjs";

/**
 * Every page at phone size: nothing may be wider than the screen (no sideways
 * page scroll), and each page is screenshotted for review.
 */
test.use({ ...devices["Pixel 7"] });
test.describe.configure({ mode: "serial" });

const PW = "mobile-pass-123";
const staff = { name: "Meena Joshi", email: "meena@mobile.test", password: PW };
const learner = { name: "Arjun Mehta", email: "arjun@mobile.test", password: PW };
const state = {};
const ctxs = {};

/** Elements that stick out past the right edge, ignoring content inside sideways-scrolling containers. */
async function overflow(page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const pageScroll = document.documentElement.scrollWidth - vw;
    const scrollsX = (el) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === "auto" || ox === "scroll" || ox === "hidden") return true;
      }
      return false;
    };
    const offenders = [];
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > vw + 1 && !scrollsX(el) && getComputedStyle(el).position !== "fixed") {
        offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} → ${Math.round(r.right)}px`);
      }
    }
    return { pageScroll, offenders: offenders.slice(0, 5) };
  });
}

async function check(page, path, name) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const o = await overflow(page);
  await shot(page, `m-${name}`);
  expect(o.pageScroll, `${path} scrolls sideways by ${o.pageScroll}px: ${o.offenders.join(" | ")}`).toBeLessThanOrEqual(1);
}

test.afterAll(async () => {
  for (const c of Object.values(ctxs)) await c.close();
});

test("setup: a school with a test and one finished attempt", async ({ browser }) => {
  for (const who of [staff, learner]) {
    ctxs[who.email] = await browser.newContext({ ...devices["Pixel 7"] });
    expect((await ctxs[who.email].request.post("/api/auth/register", { data: who })).ok()).toBe(true);
  }
  const s = ctxs[staff.email].request;
  await s.post("/api/orgs", { data: { name: "Sunrise International School", type: "school" } });
  const quiz = await (
    await s.post("/api/quizzes", {
      data: {
        title: "Science revision: forces and motion",
        description: "Ten minutes on Newton's laws.",
        category: "Science",
        visibility: "public",
        settings: { timeLimitMinutes: 10, tabSwitchPolicy: "flag" },
        questions: [
          { question: "What is the unit of force?", options: ["Newton", "Joule", "Watt", "Pascal"], answer: "Newton", explanation: "Force is measured in newtons (N)." },
          { question: "An object at rest stays at rest unless acted on by an unbalanced force. Which law is this?", options: ["First law", "Second law", "Third law", "Law of gravitation"], answer: "First law" },
        ],
      },
    })
  ).json();
  state.quizId = quiz.quiz.id;
  await s.post("/api/groups", { data: { name: "Class 9-A", description: "Science section" } });

  const l = ctxs[learner.email].request;
  const org = await (await s.get("/api/orgs")).json();
  const code = (await (await import("./helpers.mjs")).db().then((d) => d.collection("organizations").findOne({ name: "Sunrise International School" }))).joinCode;
  expect(org.organizations.length).toBe(1);
  await l.post("/api/orgs/join", { data: { code } });
  const start = await (await l.post(`/api/quizzes/${state.quizId}/attempts`)).json();
  await l.post(`/api/attempts/${start.attemptId}/submit`, { data: { answers: { 0: "Newton", 1: "Second law" } } });
  state.attemptId = start.attemptId;
});

test("public pages fit a phone screen", async ({ page }) => {
  for (const [path, name] of [["/", "landing"], ["/for/schools", "for-schools"], ["/explore", "explore"], ["/login", "login"], ["/register", "register"], ["/forgot-password", "forgot"]]) {
    await check(page, path, name);
  }
  await check(page, `/take/${state.quizId}`, "take-start-signed-out");
});

test("staff pages fit a phone screen", async () => {
  const page = await ctxs[staff.email].newPage();
  for (const [path, name] of [
    ["/dashboard", "staff-dashboard"],
    ["/assessments", "staff-assessments"],
    ["/assessments/new", "builder"],
    [`/assessments/${state.quizId}`, "analytics"],
    ["/people", "people"],
    ["/groups", "groups"],
    ["/settings", "settings"],
    ["/account", "account"],
    ["/onboarding", "onboarding"],
    [`/results/${state.attemptId}`, "result-as-teacher"],
  ]) {
    await check(page, path, name);
  }

  // The menu opens as a drawer on phones
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await shot(page, "m-menu-open");
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: /tests/i }).first().click();
  await expect(page).toHaveURL(/\/assessments/);
  await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);
  await page.close();
});

test("student pages and the test player fit a phone screen", async () => {
  const page = await ctxs[learner.email].newPage();
  for (const [path, name] of [
    ["/dashboard", "student-dashboard"],
    ["/assessments", "student-assessments"],
    ["/results", "results-history"],
    [`/results/${state.attemptId}`, "result-review"],
    [`/take/${state.quizId}/leaderboard`, "leaderboard"],
    [`/take/${state.quizId}`, "take-start"],
  ]) {
    await check(page, path, name);
  }

  await page.getByRole("button", { name: /start/i }).click();
  await expect(page.getByRole("radiogroup")).toBeVisible();
  await page.getByRole("radio").first().tap();
  const o = await overflow(page);
  await shot(page, "m-player");
  expect(o.pageScroll, o.offenders.join(" | ")).toBeLessThanOrEqual(1);

  // Answer options are comfortable to tap (at least 44px tall)
  const box = await page.getByRole("radio").first().boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await page.close();
});
