import { test, expect } from "@playwright/test";
import mongoose from "mongoose";
import { db, shot } from "./helpers.mjs";

/**
 * Per-question timer and tab-switch rules: set up in the builder, enforced by
 * the server, reflected in score, rank and flags.
 */
test.describe.configure({ mode: "serial" });

const PW = "integrity-pass-1";
const author = { name: "Nisha Rao", email: "nisha@example.com", password: PW };
const taker = { name: "Kabir Shah", email: "kabir@example.com", password: PW };
const ctxs = {};
let quizId;

const oid = (id) => new mongoose.Types.ObjectId(String(id));

async function userContext(browser, who) {
  const context = await browser.newContext();
  const res = await context.request.post("/api/auth/register", { data: who });
  expect(res.ok()).toBe(true);
  ctxs[who.email] = context;
  return context;
}

/** Simulates switching away from the tab and back. */
async function leaveAndReturn(page) {
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

test.afterAll(async () => {
  for (const c of Object.values(ctxs)) await c.close();
});

test("author sets a per-question timer and a tab-switch deduction in the builder", async ({ browser }) => {
  const page = await (await userContext(browser, author)).newPage();
  await page.goto("/assessments/new");
  await page.getByLabel("Title").fill("Rapid fire capitals");

  const qs = [
    ["Capital of France?", "Paris", "Lyon"],
    ["Capital of Japan?", "Tokyo", "Osaka"],
    ["Capital of Kenya?", "Nairobi", "Mombasa"],
  ];
  for (let i = 0; i < qs.length; i++) {
    if (i > 0) await page.getByRole("button", { name: /add question/i }).click();
    const q = page.locator(`[aria-label="Question ${i + 1}"]`).first();
    await q.getByLabel("Question", { exact: true }).fill(qs[i][0]);
    await q.getByLabel("Option A", { exact: true }).fill(qs[i][1]);
    await q.getByLabel("Option B", { exact: true }).fill(qs[i][2]);
    await q.getByLabel("Mark option A as the correct answer").click();
  }

  await page.getByLabel("Time per question").selectOption("10");
  await page.getByLabel("If someone leaves the test").selectOption("penalize");
  await page.getByLabel("Deduct per switch").fill("25");
  await shot(page, "30-builder-integrity");
  await page.getByRole("button", { name: /publish/i }).last().click();
  await expect(page).toHaveURL(/\/assessments\/[a-f0-9]{24}$/);
  quizId = page.url().split("/").pop();

  const quiz = await (await db()).collection("quizzes").findOne({ _id: oid(quizId) });
  expect(quiz.settings).toMatchObject({ questionTimeSeconds: 10, tabSwitchPolicy: "penalize", tabSwitchPenalty: 25 });
});

test("taker: one question at a time, timer moves on, leaving is penalised and flagged", async ({ browser }) => {
  test.setTimeout(90_000);
  const page = await (await userContext(browser, taker)).newPage();
  await page.goto(`/take/${quizId}`);
  await expect(page.getByText(/each question has 10 seconds/i)).toBeVisible();
  await expect(page.getByText(/takes 25% off your score each time/i)).toBeVisible();
  await page.getByRole("button", { name: /^start/i }).click();

  // Q1: answer, then leave the tab once
  await expect(page.getByText("Question 1 of 3")).toBeVisible();
  await expect(page.getByRole("timer", { name: /seconds left for this question/ })).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(2); // only the current question is on the page
  await page.getByRole("radio", { name: /Paris/ }).click();
  await leaveAndReturn(page);
  await expect(page.getByRole("dialog", { name: "You left the test" })).toBeVisible();
  await expect(page.getByText(/25% is taken off your score/)).toBeVisible();
  await shot(page, "31-left-warning");
  await page.getByRole("button", { name: "Back to the test" }).click();
  await expect(page.getByText("Left 1 time so far")).toBeVisible();
  await shot(page, "32-player-per-question");
  await page.getByRole("button", { name: "Next question" }).click();

  // Q2: let the clock run out; the server moves on
  await expect(page.getByText("Question 2 of 3")).toBeVisible();
  await expect(page.getByRole("button", { name: /previous/i })).toHaveCount(0);
  await expect(page.getByText("Question 3 of 3")).toBeVisible({ timeout: 20_000 });

  // Q3: answer and finish
  await page.getByRole("radio", { name: /Nairobi/ }).click();
  await page.getByRole("button", { name: "Submit answers" }).first().click();
  await expect(page).toHaveURL(/\/results\/[a-f0-9]{24}/);
  await expect(page.getByText("Left the test 1 time")).toBeVisible();
  await expect(page.getByText(/25%\s*deducted from 66\.7%/)).toBeVisible();
  await page.waitForTimeout(1200);
  await shot(page, "33-result-penalised");

  const attempt = await (await db()).collection("attempts").findOne({ quiz: oid(quizId), status: "submitted" });
  expect(attempt).toMatchObject({ rawScore: 66.7, penalty: 25, score: 41.7, tabSwitches: 1, flagged: true, correct: 2 });

  await page.goto(`/take/${quizId}/leaderboard`);
  await expect(page.getByText("Left 1×")).toBeVisible();
  await shot(page, "34-leaderboard-flag");
});

test("server: can't read ahead, answer other questions, or answer late", async ({ browser }) => {
  const req = ctxs[taker.email].request;
  const start = await (await req.post(`/api/quizzes/${quizId}/attempts`)).json();
  expect(start.sequential).toBe(true);
  expect(start.questions).toHaveLength(1); // no reading ahead
  const { attemptId } = start;
  const current = start.questions[0].index;
  const other = [0, 1, 2].find((i) => i !== current);
  const quiz = await (await db()).collection("quizzes").findOne({ _id: oid(quizId) });

  // Answering a question that isn't on screen is ignored
  await req.patch(`/api/attempts/${attemptId}`, { data: { answers: { [other]: quiz.questions[other].answer } } });
  let a = await (await db()).collection("attempts").findOne({ _id: oid(attemptId) });
  expect(a.answers?.[other]).toBeUndefined();

  // Answering after the question's time is up is ignored
  await (await db()).collection("attempts").updateOne({ _id: oid(attemptId) }, { $set: { positionStartedAt: new Date(Date.now() - 60_000) } });
  const late = await req.post(`/api/attempts/${attemptId}/advance`, { data: { position: 0, answer: quiz.questions[current].answer } });
  expect(late.ok()).toBe(true);
  a = await (await db()).collection("attempts").findOne({ _id: oid(attemptId) });
  expect(a.answers?.[current]).toBeUndefined();
  expect(a.currentPosition).toBe(1);

  // Repeating an advance for a question already passed doesn't skip another one
  const again = await (await req.post(`/api/attempts/${attemptId}/advance`, { data: { position: 0, answer: null } })).json();
  expect(again.position).toBe(1);

  await req.post(`/api/attempts/${attemptId}/submit`, { data: { answers: {} } });
});

test("auto-submit after the set number of switches; flag-only keeps the score", async () => {
  const authorReq = ctxs[author.email].request;
  const takerReq = ctxs[taker.email].request;
  const make = async (title, settings) => {
    const res = await authorReq.post("/api/quizzes", {
      data: { title, visibility: "link", settings, questions: [{ question: "1 + 1?", options: ["2", "3"], answer: "2" }] },
    });
    return (await res.json()).quiz.id;
  };
  const resetDebounce = (id) =>
    db().then((d) => d.collection("attempts").updateOne({ _id: oid(id) }, { $set: { lastLeaveAt: new Date(0) } }));

  // auto_submit after 2
  const strictId = await make("Strict quiz", { tabSwitchPolicy: "auto_submit", tabSwitchLimit: 2 });
  const s = await (await takerReq.post(`/api/quizzes/${strictId}/attempts`)).json();
  await takerReq.patch(`/api/attempts/${s.attemptId}`, { data: { answers: { 0: "2" } } });
  const first = await (await takerReq.post(`/api/attempts/${s.attemptId}/events`, { data: { type: "leave" } })).json();
  expect(first).toMatchObject({ tabSwitches: 1, submitted: false });
  // A second report within 1.5s (blur + hidden for the same switch) counts once
  const dup = await (await takerReq.post(`/api/attempts/${s.attemptId}/events`, { data: { type: "leave" } })).json();
  expect(dup.tabSwitches).toBe(1);
  await resetDebounce(s.attemptId);
  const second = await (await takerReq.post(`/api/attempts/${s.attemptId}/events`, { data: { type: "leave" } })).json();
  expect(second).toMatchObject({ tabSwitches: 2, submitted: true });
  const strict = await (await db()).collection("attempts").findOne({ _id: oid(s.attemptId) });
  expect(strict).toMatchObject({ status: "submitted", submitReason: "tab_switch", score: 100, flagged: true });

  // flag only
  const flagId = await make("Flag quiz", { tabSwitchPolicy: "flag" });
  const f = await (await takerReq.post(`/api/quizzes/${flagId}/attempts`)).json();
  await takerReq.post(`/api/attempts/${f.attemptId}/events`, { data: { type: "leave" } });
  await takerReq.post(`/api/attempts/${f.attemptId}/submit`, { data: { answers: { 0: "2" } } });
  const flagged = await (await db()).collection("attempts").findOne({ _id: oid(f.attemptId) });
  expect(flagged).toMatchObject({ score: 100, penalty: 0, flagged: true, tabSwitches: 1 });

  // tracking off: leaving isn't counted
  const offId = await make("Relaxed quiz", { tabSwitchPolicy: "off" });
  const o = await (await takerReq.post(`/api/quizzes/${offId}/attempts`)).json();
  const off = await (await takerReq.post(`/api/attempts/${o.attemptId}/events`, { data: { type: "leave" } })).json();
  expect(off.tabSwitches).toBe(0);
});

test("CSV export shows switches and deductions", async () => {
  const csv = await (await ctxs[author.email].request.get(`/api/quizzes/${quizId}/export`)).text();
  expect(csv).toContain("Tab switches");
  expect(csv).toMatch(/Kabir Shah,kabir@example\.com,,1,41\.7,66\.7,25,Fail,2,3,\d+,1,Yes,Submitted/);
});
