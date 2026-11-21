import { defineConfig, devices } from "@playwright/test";

// Run through `npm run test:e2e`, which starts the server and database first.
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./e2e/.output/results",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE || "http://localhost:3200",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
