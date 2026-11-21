/**
 * Production Android build:
 *   node scripts/build-release.mjs
 * Builds signed, minified release APKs (one per CPU type + universal) and
 * copies them to mobile/release/ as Quizen-<version>-<abi>.apk.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ANDROID = join(ROOT, "android");
const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

if (!existsSync(join(ANDROID, "keystore.properties"))) {
  console.warn("! android/keystore.properties not found: the build will be signed with the DEBUG key (not for distribution).");
}

const gradlew = join(ANDROID, process.platform === "win32" ? "gradlew.bat" : "gradlew");
execFileSync(gradlew, ["assembleRelease", "--no-daemon"], { cwd: ANDROID, stdio: "inherit", shell: process.platform === "win32" });

const outDir = join(ANDROID, "app/build/outputs/apk/release");
const dest = join(ROOT, "release");
mkdirSync(dest, { recursive: true });

for (const file of readdirSync(outDir).filter((f) => f.endsWith(".apk"))) {
  // app-arm64-v8a-release.apk -> Quizen-1.0.0-arm64-v8a.apk
  const abi = file.replace(/^app-/, "").replace(/-release\.apk$/, "");
  const name = `Quizen-${version}-${abi}.apk`;
  copyFileSync(join(outDir, file), join(dest, name));
  console.log(`${name.padEnd(32)} ${(statSync(join(dest, name)).size / 1024 / 1024).toFixed(1)} MB`);
}
console.log(`\nAPKs in ${dest}`);
