import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { expect } from "@playwright/test";

let conn;
/** Direct handle on the throwaway test database (to read tokens and simulate time passing). */
export async function db() {
  if (!conn) conn = await mongoose.createConnection(process.env.E2E_MONGO).asPromise();
  return conn.db;
}

/** Emails are logged by the server (MAIL_TRANSPORT=log); pull the latest link for an address. */
export async function linkFromEmail(to, pathPrefix) {
  for (let i = 0; i < 20; i++) {
    const log = readFileSync(process.env.E2E_LOG, "utf8");
    const blocks = log.split("[email] To: ").filter((b) => b.startsWith(to));
    const last = blocks.at(-1);
    const m = last?.match(new RegExp(`https?://[^\\s]+${pathPrefix}[^\\s]+`));
    if (m) return new URL(m[0]).pathname + new URL(m[0]).search;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No email to ${to} containing ${pathPrefix}`);
}

export const SHOTS = new URL("./.output/screens/", import.meta.url);
export async function shot(page, name) {
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname.replace(/^\/([A-Za-z]:)/, "$1"), fullPage: true });
}

export async function register(page, { name, email, password }, path = "/register") {
  await page.goto(path);
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: /create account/i }).click();
}

export async function signIn(page, { email, password }) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}
