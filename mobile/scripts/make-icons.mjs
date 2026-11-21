/**
 * Generates every app icon from one design: the Quizen answer bubble
 * (white ring, yellow fill) on ink navy.
 *
 *   node scripts/make-icons.mjs
 *
 * Writes Android legacy + round + adaptive icons, the iOS AppIcon set,
 * and a 512px store icon (assets/icon-512.png). Uses `sharp` from the
 * web app's dependencies.
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("../../node_modules/sharp");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const INK = "#16223f";
const MARK = "#ffe45c";

/** The mark itself, centred in a 1024 square; `scale` shrinks it for the adaptive safe zone. */
const mark = (scale = 1) => {
  const c = 512;
  const ring = 300 * scale;
  return `
    <circle cx="${c}" cy="${c}" r="${ring}" fill="none" stroke="#ffffff" stroke-width="${60 * scale}"/>
    <circle cx="${c}" cy="${c}" r="${ring * 0.58}" fill="${MARK}"/>`;
};

const svg = ({ shape, background = true, scale = 1 }) => {
  const bg = !background
    ? ""
    : shape === "circle"
      ? `<circle cx="512" cy="512" r="512" fill="${INK}"/>`
      : shape === "rounded"
        ? `<rect width="1024" height="1024" rx="225" fill="${INK}"/>`
        : `<rect width="1024" height="1024" fill="${INK}"/>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg}${mark(scale)}</svg>`);
};

async function png(file, size, opts) {
  mkdirSync(dirname(file), { recursive: true });
  await sharp(svg(opts)).resize(size, size).png({ compressionLevel: 9 }).toFile(file);
}

const res = join(ROOT, "android/app/src/main/res");
const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

for (const [d, f] of Object.entries(densities)) {
  // Legacy launchers (Android 7 and older)
  await png(join(res, `mipmap-${d}/ic_launcher.png`), 48 * f, { shape: "rounded" });
  await png(join(res, `mipmap-${d}/ic_launcher_round.png`), 48 * f, { shape: "circle" });
  // Adaptive icon foreground (Android 8+): 108dp canvas, mark kept inside the 66dp safe zone
  await png(join(res, `mipmap-${d}/ic_launcher_foreground.png`), 108 * f, { background: false, scale: 0.62 });
}

mkdirSync(join(res, "mipmap-anydpi-v26"), { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
writeFileSync(join(res, "mipmap-anydpi-v26/ic_launcher.xml"), adaptive);
writeFileSync(join(res, "mipmap-anydpi-v26/ic_launcher_round.xml"), adaptive);
writeFileSync(
  join(res, "values/ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${INK}</color>\n</resources>\n`
);

// iOS: square, no transparency (iOS applies its own corner mask)
const ios = join(ROOT, "ios/QuizenMobile/Images.xcassets/AppIcon.appiconset");
const iosSizes = [
  ["20x20", 2], ["20x20", 3], ["29x29", 2], ["29x29", 3],
  ["40x40", 2], ["40x40", 3], ["60x60", 2], ["60x60", 3], ["1024x1024", 1],
];
const images = [];
for (const [size, scale] of iosSizes) {
  const px = Number(size.split("x")[0]) * scale;
  const filename = `icon-${px}.png`;
  await png(join(ios, filename), px, { shape: "square" });
  images.push({ idiom: size === "1024x1024" ? "ios-marketing" : "iphone", scale: `${scale}x`, size, filename });
}
writeFileSync(join(ios, "Contents.json"), JSON.stringify({ images, info: { author: "xcode", version: 1 } }, null, 2) + "\n");

// Store listing / resume
await png(join(ROOT, "assets/icon-512.png"), 512, { shape: "rounded" });
console.log("icons written");
