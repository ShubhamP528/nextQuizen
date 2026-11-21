import { test, expect, request as pwRequest } from "@playwright/test";

/**
 * The API as the React Native app uses it: token sign-in via `X-Client: mobile`,
 * `Authorization: Bearer` on every call, and the mobile-only read endpoints.
 */
test.describe.configure({ mode: "serial" });

const BASE = process.env.E2E_BASE || "http://localhost:3200";
const PW = "mobile-api-pass-1";
const state = {};

async function mobileClient(token) {
  return pwRequest.newContext({
    baseURL: BASE,
    // Its own client IP, like a separate phone, so it has its own sign-up rate-limit bucket
    extraHTTPHeaders: { "X-Client": "mobile", "X-Forwarded-For": "10.20.30.40", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
}

test("sign-up from the app returns a token and sets no cookie", async () => {
  const anon = await mobileClient();
  const res = await anon.post("/api/auth/register", { data: { name: "App Teacher", email: "teacher@app.test", password: PW } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
  expect(res.headers()["set-cookie"]).toBeUndefined();
  state.teacherToken = body.token;

  const learner = await (await anon.post("/api/auth/register", { data: { name: "App Learner", email: "learner@app.test", password: PW } })).json();
  state.learnerToken = learner.token;
  await anon.dispose();
});

test("the website's sign-in never exposes a token to JavaScript", async ({ request }) => {
  const res = await request.post("/api/auth/login", { data: { email: "teacher@app.test", password: PW } });
  expect(res.ok()).toBe(true);
  expect((await res.json()).token).toBeUndefined();
  expect(res.headers()["set-cookie"]).toContain("qz_session=");
  expect(res.headers()["set-cookie"]).toMatch(/HttpOnly/i);
});

test("bearer tokens authenticate every mobile endpoint", async () => {
  const teacher = await mobileClient(state.teacherToken);
  expect((await (await teacher.get("/api/me")).json()).user.email).toBe("teacher@app.test");

  await teacher.post("/api/orgs", { data: { name: "App Academy", type: "college" } });
  const quiz = await (
    await teacher.post("/api/quizzes", {
      data: {
        title: "Mobile check",
        visibility: "public",
        settings: { showLeaderboard: true },
        questions: [{ question: "2 + 2?", options: ["4", "5"], answer: "4" }],
      },
    })
  ).json();
  state.quizId = quiz.quiz.id;

  const dash = await (await teacher.get("/api/dashboard")).json();
  expect(dash.context.staff).toBe(true);
  expect(dash.context.terms.assessment).toBe("Exam");
  expect(dash.overview.published).toBe(1);

  const learner = await mobileClient(state.learnerToken);
  const summary = await (await learner.get(`/api/quizzes/${state.quizId}/summary`)).json();
  expect(summary).toMatchObject({ canTake: true, canManage: false, attemptsUsed: 0 });
  expect(JSON.stringify(summary)).not.toContain('"answer"');

  const start = await (await learner.post(`/api/quizzes/${state.quizId}/attempts`)).json();
  await learner.post(`/api/attempts/${start.attemptId}/submit`, { data: { answers: { 0: "4" } } });
  const mine = await (await learner.get("/api/attempts")).json();
  expect(mine.attempts[0]).toMatchObject({ quizTitle: "Mobile check", score: 100 });

  const board = await (await learner.get(`/api/quizzes/${state.quizId}/leaderboard`)).json();
  expect(board.entries[0]).toMatchObject({ name: "App Learner", rank: 1 });
  expect(board.me).toBeTruthy();

  // Analytics only for people who manage the quiz
  expect((await learner.get(`/api/quizzes/${state.quizId}/analytics`)).status()).toBe(403);
  const analytics = await (await teacher.get(`/api/quizzes/${state.quizId}/analytics`)).json();
  expect(analytics.summary.participants).toBe(1);

  await teacher.dispose();
  await learner.dispose();
});

test("invalid or revoked tokens are rejected", async () => {
  const forged = await mobileClient("not.a.token");
  expect((await forged.get("/api/me")).status()).toBe(401);
  await forged.dispose();

  // "Sign out of all devices" revokes existing tokens
  const learner = await mobileClient(state.learnerToken);
  expect((await learner.delete("/api/me/sessions")).ok()).toBe(true);
  expect((await learner.get("/api/me")).status()).toBe(401);
  await learner.dispose();
});
