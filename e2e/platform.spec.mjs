import { test, expect } from "@playwright/test";
import crypto from "node:crypto";
import { db, linkFromEmail, register, shot, signIn } from "./helpers.mjs";

/**
 * One school, end to end:
 *   owner sets up the school -> invites a teacher by email -> two students join by code
 *   -> owner makes a class -> teacher builds and assigns a timed test
 *   -> student takes it -> results, review, analytics, CSV
 *   -> permission boundaries, deadline enforcement, password reset.
 */
test.describe.configure({ mode: "serial" });

const PW = "correct-horse-42";
const owner = { name: "Priya Sharma", email: "priya@greenfield.edu", password: PW };
const teacher = { name: "Rahul Verma", email: "rahul@greenfield.edu", password: PW };
const aarav = { name: "Aarav Patel", email: "aarav@greenfield.edu", password: PW };
const meera = { name: "Meera Iyer", email: "meera@greenfield.edu", password: PW };

const state = {};
const ctxs = {};

async function as(browser, who) {
  if (!ctxs[who.email]) {
    ctxs[who.email] = await browser.newContext();
    const page = await ctxs[who.email].newPage();
    await signIn(page, who);
    await page.close();
  }
  return ctxs[who.email].newPage();
}

test.afterAll(async () => {
  for (const c of Object.values(ctxs)) await c.close();
});

test("landing page: the sample question can be answered", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await shot(page, "01-landing");
  const options = page.getByRole("radio");
  if (await options.count()) {
    await options.first().click();
    await shot(page, "02-landing-answered");
  }
  await page.goto("/explore");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("owner registers and sets up a school", async ({ browser }) => {
  const context = await browser.newContext();
  ctxs[owner.email] = context;
  const page = await context.newPage();
  await register(page, owner);
  await expect(page).toHaveURL(/\/onboarding/);
  await shot(page, "03-onboarding");

  await page.getByRole("radio", { name: /school/i }).first().check();
  await page.getByLabel("Name", { exact: true }).fill("Greenfield Public School");
  await page.getByRole("button", { name: "Create organization" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Greenfield Public School").first()).toBeVisible();
  await shot(page, "04-dashboard-owner-empty");

  const org = await (await db()).collection("organizations").findOne({ name: "Greenfield Public School" });
  expect(org.type).toBe("school");
  state.joinCode = org.joinCode;
  const m = await (await db()).collection("memberships").findOne({ org: org._id });
  expect(m.role).toBe("owner");
});

test("owner invites a teacher by email; the teacher accepts", async ({ browser }) => {
  const page = await as(browser, owner);
  await page.goto("/people");
  await expect(page.getByText(state.joinCode).first()).toBeVisible();
  await page.getByRole("button", { name: /invite people/i }).click();
  await page.getByLabel("Email addresses").fill(teacher.email);
  await page.getByRole("dialog").getByLabel("Role", { exact: true }).selectOption("instructor");
  await shot(page, "05-invite-modal");
  await page.getByRole("dialog").getByRole("button", { name: /invite|send/i }).last().click();
  await expect(page.getByText("Invites sent")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();

  const invitePath = await linkFromEmail(teacher.email, "/invite/");
  const tPage = await (ctxs[teacher.email] = await browser.newContext()).newPage();
  await tPage.goto(invitePath);
  await expect(tPage.getByText("Greenfield Public School").first()).toBeVisible();
  await shot(tPage, "06-invite-landing");
  await tPage.getByRole("link", { name: /create account|sign up|register/i }).first().click();
  await tPage.getByLabel("Full name").fill(teacher.name);
  await tPage.getByLabel("Email", { exact: true }).fill(teacher.email);
  await tPage.getByLabel("Password", { exact: true }).fill(teacher.password);
  await tPage.getByRole("button", { name: "Create account" }).click();
  await expect(tPage).toHaveURL(/\/dashboard/);

  const user = await (await db()).collection("users").findOne({ email: teacher.email });
  const m = await (await db()).collection("memberships").findOne({ user: user._id });
  expect(m.role).toBe("instructor");
});

test("two students join with the code", async ({ browser }) => {
  for (const s of [aarav, meera]) {
    const context = await browser.newContext();
    ctxs[s.email] = context;
    const page = await context.newPage();
    await page.goto(`/join/${state.joinCode}`);
    await expect(page.getByText("Greenfield Public School").first()).toBeVisible();
    if (s === aarav) await shot(page, "07-join-by-code");
    await page.getByRole("link", { name: /create account|sign up|register/i }).first().click();
    await page.getByLabel("Full name").fill(s.name);
    await page.getByLabel("Email", { exact: true }).fill(s.email);
    await page.getByLabel("Password", { exact: true }).fill(s.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  }
  const count = await (await db()).collection("memberships").countDocuments({ role: "member" });
  expect(count).toBe(2);
});

test("owner creates a class containing only Aarav", async ({ browser }) => {
  const page = await as(browser, owner);
  await page.goto("/groups");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/class/i);
  await page.getByRole("button", { name: /class/i }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill("Class 8-B");
  await dialog.getByRole("checkbox", { name: /Aarav/ }).check();
  await shot(page, "08-create-class");
  await dialog.getByRole("button", { name: /create class/i }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Class 8-B").first()).toBeVisible();

  await expect
    .poll(async () => (await (await db()).collection("groups").findOne({ name: "Class 8-B" }))?.members.length, { timeout: 5000 })
    .toBe(1);
});

test("teacher builds a timed test and assigns it to the class", async ({ browser }) => {
  const page = await as(browser, teacher);
  await page.goto("/assessments/new");
  await page.getByLabel("Title").fill("Fractions check");

  const q1 = page.getByRole("group", { name: "Question 1" }).or(page.locator('[aria-label="Question 1"]')).first();
  await q1.getByLabel("Question", { exact: true }).fill("What is 1/2 + 1/4?");
  await q1.getByLabel("Option A", { exact: true }).fill("3/4");
  await q1.getByLabel("Option B", { exact: true }).fill("2/6");
  await q1.getByLabel("Mark option A as the correct answer").click();

  await page.getByRole("button", { name: /add question/i }).click();
  const q2 = page.locator('[aria-label="Question 2"]').first();
  await q2.getByLabel("Question", { exact: true }).fill("Which is larger?");
  await q2.getByLabel("Option A", { exact: true }).fill("2/3");
  await q2.getByLabel("Option B", { exact: true }).fill("3/5");
  await q2.getByLabel("Mark option A as the correct answer").click();

  await page.getByLabel("Time limit").fill("10");
  await page.getByLabel("Pass mark").fill("50");
  await page.getByText(/specific classes or people/i).click();
  await page.getByRole("checkbox", { name: /Class 8-B/ }).check();
  await shot(page, "09-builder");

  await page.getByRole("button", { name: /publish/i }).last().click();
  await expect(page).toHaveURL(/\/assessments\/[a-f0-9]{24}$/);
  state.quizId = page.url().split("/").pop();
  await shot(page, "10-assessment-overview-empty");

  const quiz = await (await db()).collection("quizzes").findOne({ title: "Fractions check" });
  expect(quiz.visibility).toBe("assigned");
  expect(quiz.status).toBe("published");
  expect(quiz.settings.timeLimitMinutes).toBe(10);
  expect(quiz.questions.map((q) => q.answer)).toEqual(["3/4", "2/3"]);
});

test("a student outside the class can't see or open the test", async ({ browser }) => {
  const page = await as(browser, meera);
  await page.goto("/dashboard");
  await expect(page.getByText("Fractions check")).toHaveCount(0);
  await page.goto(`/take/${state.quizId}`);
  await expect(page.getByRole("button", { name: /start/i })).toHaveCount(0);
  await expect(page.getByText(/access/i).first()).toBeVisible();
});

test("Aarav takes the test: one right, one wrong", async ({ browser }) => {
  const page = await as(browser, aarav);
  await page.goto("/dashboard");
  await expect(page.getByText("Fractions check")).toBeVisible();
  await shot(page, "11-dashboard-student");

  await page.goto(`/take/${state.quizId}`);
  await shot(page, "12-start-screen");
  await page.getByRole("button", { name: /^start/i }).click();
  await expect(page.getByRole("timer")).toBeVisible();

  await page.getByRole("radio", { name: /3\/4/ }).click();
  await page.waitForTimeout(400); // let the bubble fill transition finish
  await shot(page, "13-player");
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByRole("radio", { name: /3\/5/ }).click(); // wrong on purpose

  await page.getByRole("button", { name: "Review and submit" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Submit answers" }).click();
  await expect(page).toHaveURL(/\/results\/[a-f0-9]{24}/);
  await expect(page.getByText("50%").first()).toBeVisible();
  await page.waitForTimeout(1200); // let the highlighter animation finish
  await shot(page, "14-result-review");

  const attempt = await (await db()).collection("attempts").findOne({ quiz: new (await import("mongoose")).default.Types.ObjectId(state.quizId), status: "submitted" });
  expect(attempt.score).toBe(50);
  expect(attempt.passed).toBe(true);
  expect(attempt.correct).toBe(1);
  state.attemptId = String(attempt._id);
});

test("students can't read answers or manage anything", async ({ browser }) => {
  const page = await as(browser, aarav);
  const quiz = await page.request.get(`/api/quizzes/${state.quizId}`);
  expect(quiz.ok()).toBe(true);
  expect(JSON.stringify(await quiz.json())).not.toContain('"answer"');

  expect((await page.request.put(`/api/quizzes/${state.quizId}`, { data: { title: "hacked", questions: [] } })).status()).toBeGreaterThanOrEqual(400);
  expect((await page.request.delete(`/api/quizzes/${state.quizId}`)).status()).toBe(403);
  expect((await page.request.get("/api/members")).status()).toBe(403);
  expect((await page.request.post("/api/groups", { data: { name: "x" } })).status()).toBe(403);
  expect((await page.request.get(`/api/quizzes/${state.quizId}/export`)).status()).toBe(403);

  await page.goto("/settings");
  await expect(page).toHaveURL(/\/dashboard/);

  // Meera can't read Aarav's result
  const meeraPage = await as(browser, meera);
  expect((await meeraPage.request.get(`/api/attempts/${state.attemptId}`)).status()).toBe(403);
});

test("teacher sees analytics and exports CSV", async ({ browser }) => {
  const page = await as(browser, teacher);
  await page.goto(`/assessments/${state.quizId}`);
  await expect(page.getByText("Aarav Patel").first()).toBeVisible();
  await shot(page, "15-analytics");

  const csv = await page.request.get(`/api/quizzes/${state.quizId}/export`);
  expect(csv.ok()).toBe(true);
  const text = await csv.text();
  expect(text).toContain("Aarav Patel");
  expect(text).toContain("Pass");

  // Questions are locked once results exist
  const editor = await (await page.request.get(`/api/quizzes/${state.quizId}`)).json();
  const changed = { ...editor.quiz, questions: editor.quiz.questions.slice(0, 1) };
  const res = await page.request.put(`/api/quizzes/${state.quizId}`, { data: changed });
  expect(res.status()).toBe(400);
  expect((await res.json()).error).toMatch(/locked/i);
});

test("the server enforces the deadline", async ({ browser }) => {
  const page = await as(browser, aarav);
  const start = await page.request.post(`/api/quizzes/${state.quizId}/attempts`);
  expect(start.ok()).toBe(true);
  const { attemptId, questions, deadline } = await start.json();
  expect(new Date(deadline).getTime()).toBeGreaterThan(Date.now() + 9 * 60_000);

  // Autosave one correct answer, then let the clock run out
  const save = await page.request.patch(`/api/attempts/${attemptId}`, { data: { answers: { [questions[0].index]: "3/4" } } });
  expect(save.ok()).toBe(true);
  await (await db()).collection("attempts").updateOne(
    { _id: new (await import("mongoose")).default.Types.ObjectId(attemptId) },
    { $set: { deadline: new Date(Date.now() - 60_000) } }
  );

  // Answers sent after the deadline are ignored; only the autosaved one counts
  const late = await page.request.post(`/api/attempts/${attemptId}/submit`, { data: { answers: { 0: "3/4", 1: "2/3" } } });
  const body = await late.json();
  expect(body.late).toBe(true);
  expect(body.score).toBe(50);
  expect((await page.request.patch(`/api/attempts/${attemptId}`, { data: { answers: { 1: "2/3" } } })).status()).toBe(400);
});

test("leaderboard and results history", async ({ browser }) => {
  const page = await as(browser, aarav);
  await page.goto(`/take/${state.quizId}/leaderboard`);
  await expect(page.getByText("Aarav Patel").first()).toBeVisible();
  await shot(page, "16-leaderboard");
  await page.goto("/results");
  await expect(page.getByText("Fractions check").filter({ visible: true }).first()).toBeVisible();
  await shot(page, "17-results-history");
});

test("password reset signs out old sessions", async ({ browser }) => {
  const anon = await browser.newContext();
  const page = await anon.newPage();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(meera.email);
  await page.getByRole("button", { name: /send|reset/i }).click();
  await expect(page.getByText(/if an account exists/i)).toBeVisible();

  const resetPath = await linkFromEmail(meera.email, "/reset-password");
  await page.goto(resetPath);
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByLabel("Type it again").fill("a-brand-new-password");
  await page.getByRole("button", { name: /password/i }).click();
  await expect(page.getByText(/updated|sign in/i).first()).toBeVisible();

  // Meera's old browser session is now revoked
  const old = await as(browser, meera);
  await old.goto("/dashboard");
  await expect(old).toHaveURL(/\/login/);
  expect((await old.request.get("/api/me")).status()).toBe(401);

  await signIn(page, { email: meera.email, password: "a-brand-new-password" });
  await anon.close();
});

test("security basics: rate limit, CSRF, headers, bad tokens", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(res.headers()["x-frame-options"]).toBe("DENY");

  const csrf = await request.post("/api/orgs", { headers: { Origin: "https://evil.example" }, data: { name: "x", type: "school" } });
  expect(csrf.status()).toBe(403);

  const badInvite = await request.post("/api/auth/reset-password", { data: { token: crypto.randomBytes(32).toString("hex"), password: "whatever-123" } });
  expect(badInvite.status()).toBe(400);

  let limited = false;
  for (let i = 0; i < 12; i++) {
    const r = await request.post("/api/auth/login", { data: { email: owner.email, password: "wrong-password" } });
    if (r.status() === 429) limited = true;
  }
  expect(limited).toBe(true);
});
