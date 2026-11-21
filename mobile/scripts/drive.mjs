/**
 * Minimal Android emulator driver for manual smoke runs: finds elements by
 * testID (exposed as resource-id) or visible text via UI Automator, taps,
 * types and takes screenshots. Usage is in scripts/smoke.mjs.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ADB = join(process.env.LOCALAPPDATA || "", "Android", "Sdk", "platform-tools", "adb.exe");
const adb = (...args) => execFileSync(ADB, args, { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function dump() {
  adb("shell", "uiautomator", "dump", "/sdcard/ui.xml");
  return adb("exec-out", "cat", "/sdcard/ui.xml").toString("utf8");
}

function nodes(xml) {
  const out = [];
  for (const m of xml.matchAll(/<node ([^>]+?)\/?>/g)) {
    const attr = (k) => (m[1].match(new RegExp(`${k}="([^"]*)"`)) || [])[1] || "";
    const b = attr("bounds").match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
    if (!b) continue;
    out.push({ id: attr("resource-id"), text: attr("text"), desc: attr("content-desc"), x: (+b[1] + +b[3]) / 2, y: (+b[2] + +b[4]) / 2 });
  }
  return out;
}

/** Waits for an element matching a testID or text (string or RegExp). */
export async function find(target, { timeout = 20000 } = {}) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const n = nodes(dump()).find((x) =>
      target instanceof RegExp ? target.test(x.text) || target.test(x.desc) : x.id === target || x.id.endsWith(`:id/${target}`) || x.text === target || x.desc === target
    );
    if (n) return n;
    await sleep(500);
  }
  throw new Error(`Not found on screen: ${target}`);
}

export async function tap(target, opts) {
  const n = await find(target, opts);
  adb("shell", "input", "tap", String(Math.round(n.x)), String(Math.round(n.y)));
  await sleep(600);
}

export async function type(target, text) {
  await tap(target);
  adb("shell", "input", "text", text.replace(/ /g, "%s").replace(/([&|<>;()$`\\'"])/g, "\\$1"));
  await sleep(300);
}

export function back() {
  adb("shell", "input", "keyevent", "KEYCODE_BACK");
}

export function hideKeyboard() {
  adb("shell", "input", "keyevent", "KEYCODE_ESCAPE");
}

export async function scrollDown() {
  adb("shell", "input", "swipe", "540", "1700", "540", "700", "300");
  await sleep(500);
}

export function screenshot(dir, name) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.png`), adb("exec-out", "screencap", "-p"));
}

export { adb, sleep };
