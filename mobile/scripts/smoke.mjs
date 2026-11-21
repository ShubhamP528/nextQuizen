/**
 * Smoke run on a real Android emulator against a local throwaway API:
 *   1. from the repo root:  E2E_PORT=3000 node e2e/run.mjs --serve --no-build
 *   2. in mobile/:           npx react-native start
 *   3. in mobile/:           node scripts/smoke.mjs <apk>
 * Screenshots land in mobile/smoke-screens/.
 */
import { adb, back, find, hideKeyboard, scrollDown, screenshot, sleep, tap, type } from "./drive.mjs";

const API = "http://localhost:3000";
const OUT = new URL("../smoke-screens/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const apk = process.argv[2];
const shot = (name) => screenshot(OUT, name);

async function call(path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-Client": "mobile", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

// Seed: a teacher with a public quiz that flags leaving the app
const teacher = await call("/api/auth/register", { name: "Kavya Nair", email: "kavya@smoke.test", password: "smoke-pass-123" });
const quiz = await call(
  "/api/quizzes",
  {
    title: "Solar system basics",
    description: "Three quick questions about our planets.",
    category: "Science",
    visibility: "public",
    settings: { timeLimitMinutes: 5, tabSwitchPolicy: "flag", passingScore: 60 },
    questions: [
      { question: "Which planet is closest to the Sun?", options: ["Mercury", "Venus", "Earth", "Mars"], answer: "Mercury", explanation: "Mercury's orbit is the smallest." },
      { question: "Which planet has the most moons?", options: ["Earth", "Saturn", "Mars", "Venus"], answer: "Saturn" },
      { question: "Which planet is known as the red planet?", options: ["Jupiter", "Mars", "Neptune", "Uranus"], answer: "Mars" },
    ],
  },
  teacher.token
);
console.log("seeded quiz", quiz.quiz.id);

if (apk) adb("install", "-r", apk);
adb("shell", "pm", "clear", "com.quizen.app");
adb("reverse", "tcp:8081", "tcp:8081");
adb("shell", "am", "start", "-n", "com.quizen.app/.MainActivity");

// Sign up
await find("screen-sign-in", { timeout: 90000 });
await sleep(1500);
shot("01-sign-in");
await tap("link-sign-up");
await type("input-name", "Ishaan Verma");
await type("input-email", "ishaan@smoke.test");
await type("input-password", "smoke-pass-123");
hideKeyboard();
shot("02-sign-up");
await tap("button-sign-up");

// Home
await find("screen-home", { timeout: 30000 });
await sleep(1500);
shot("03-home");

// Explore and the quiz start screen
await tap("tab-Explore");
await find(`quiz-${quiz.quiz.id}`);
await sleep(800);
shot("04-explore");
await tap(`quiz-${quiz.quiz.id}`);
await find("screen-quiz-start");
await sleep(800);
shot("05-quiz-start");
await tap("button-start");

// Player: answer, leave the app once, come back
await find("player-question");
await tap("option-0");
await sleep(500);
shot("06-player");
adb("shell", "input", "keyevent", "KEYCODE_HOME");
await sleep(2500);
adb("shell", "am", "start", "-n", "com.quizen.app/.MainActivity");
await find(/You left/, { timeout: 15000 });
await sleep(500);
shot("07-left-warning");
back();
await sleep(800);
await tap("button-next").catch(async () => { await find(/Back to the test|Keep going|OK|Got it/); });
await tap("option-1");
await tap("button-next");
await tap("option-1");
await tap("button-submit");
await tap("button-confirm-submit").catch(() => {});

// Result
await find("screen-result", { timeout: 30000 });
await sleep(1500);
shot("08-result");
await scrollDown();
shot("09-result-answers");

// Results tab and account
await tap("button-done");
await tap("tab-Results");
await find(/Solar system basics/);
await sleep(800);
shot("10-results");
await tap("tab-Account");
await find("screen-account");
await sleep(800);
shot("11-account");
console.log("smoke run complete:", OUT);
