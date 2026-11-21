/**
 * End-to-end runner.
 *
 * Starts a throwaway in-memory MongoDB and the production Next.js server
 * pointed at it, then runs the Playwright suite. Nothing touches the
 * database or SMTP settings in .env.local.
 *
 *   npm run build && npm run test:e2e
 */
import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import { MongoMemoryServer } from "mongodb-memory-server";

// E2E_PORT lets the Android emulator use the debug URL (10.0.2.2:3000) against a throwaway database
const PORT = Number(process.env.E2E_PORT) || 3200;
const BASE = `http://localhost:${PORT}`;
const OUT = new URL("./.output/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const LOG = new URL("server.log", OUT);

const mongo = await MongoMemoryServer.create();
const MONGO_URI = mongo.getUri("quizen-e2e");
console.log(`[e2e] in-memory MongoDB at ${MONGO_URI}`);

// Explicit values win over .env.local, so real DB/SMTP/AI settings are never used
const serverEnv = {
  ...process.env,
  NODE_ENV: "production",
  PORT: String(PORT),
  MONGODB_URI: MONGO_URI,
  JWT_SECRET: "e2e-only-secret-value-that-is-long-enough-0123456789",
  APP_URL: BASE,
  MAIL_TRANSPORT: "log",
  SMTP_HOST: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  GEMINI_API_KEY: "",
  MASTER_PASSWORD: "",
};

// Build with the test env: robots.txt, the sitemap and canonical URLs bake APP_URL in at
// build time, and build-time rendering must read the throwaway DB, not the real one.
if (!process.argv.includes("--no-build")) {
  console.log("[e2e] building with test environment…");
  const built = await new Promise((resolve) => {
    const b = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build"], { env: serverEnv, stdio: ["ignore", "ignore", "inherit"] });
    b.on("exit", resolve);
  });
  if (built !== 0) {
    await mongo.stop();
    console.error("[e2e] build failed");
    process.exit(1);
  }
}

const logStream = createWriteStream(LOG);
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  env: serverEnv,
  stdio: ["ignore", "pipe", "pipe"],
});
server.stdout.pipe(logStream);
server.stderr.pipe(logStream);

async function waitForHealth() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Server did not become healthy in 60s");
}

let code = 1;
try {
  await waitForHealth();
  console.log(`[e2e] server ready at ${BASE}`);

  // --serve: keep the throwaway server running (e.g. for the Android emulator) until Ctrl+C
  if (process.argv.includes("--serve")) {
    console.log("[e2e] serving; press Ctrl+C to stop");
    await new Promise((resolve) => process.on("SIGINT", resolve));
    throw new Error("stopped");
  }
  const args = process.argv.slice(2).filter((a) => a !== "--no-build" && a !== "--mobile");
  code = await new Promise((resolve) => {
    // --mobile: drive the React Native app (Jest + Testing Library) against this server instead of the browser suite
    const child = process.argv.includes("--mobile")
      ? spawn(process.execPath, ["node_modules/jest/bin/jest.js", "--runInBand", "integration", ...args], {
          cwd: new URL("../mobile/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"),
          env: { ...process.env, QUIZEN_API_URL: BASE },
          stdio: "inherit",
        })
      : spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test", ...args], {
          env: { ...process.env, E2E_BASE: BASE, E2E_MONGO: MONGO_URI, E2E_LOG: LOG.pathname.replace(/^\/([A-Za-z]:)/, "$1") },
          stdio: "inherit",
        });
    child.on("exit", resolve);
  });
} catch (e) {
  console.error("[e2e]", e.message);
} finally {
  server.kill();
  await mongo.stop();
}
process.exit(code);
