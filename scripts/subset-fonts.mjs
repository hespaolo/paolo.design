// Subsets the SF Pro variable font to the glyphs actually needed by the site.
// The site ships EN / IT / DK copy, so we keep the full Latin range required by
// those languages (incl. æ ø å à é ü …) plus the typographic punctuation used in
// the UI.
//
// SF Pro is a huge variable font (~31.7k glyphs, axes wght/wdth/opsz). The design
// only uses the weight axis at normal width, so we pin wdth + opsz to their
// defaults and clamp wght to 100–800 (the weights the UI actually renders). That
// drops the variable-delta data that dominates the file size.
//
// Originals live in fonts-src/. Re-run with `npm run fonts:subset` if new glyphs
// or languages are ever introduced.
//
// Uses subset-font (HarfBuzz/wasm) so it needs no native toolchain.

import { readFile, writeFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import subsetFont from "subset-font";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Build the set of code points to retain.
function range(from, to) {
  let s = "";
  for (let cp = from; cp <= to; cp++) s += String.fromCodePoint(cp);
  return s;
}

const codePoints = [
  range(0x20, 0x7e), // Basic Latin (printable ASCII)
  range(0xa0, 0xff), // Latin-1 Supplement (à é ø å æ ü ç ñ © ® ° …)
  range(0x100, 0x17f), // Latin Extended-A (š ž ő ű …)
  // General punctuation / symbols used in the UI
  "‐‑‒–—―", // hyphens & dashes
  "‘’‚“”„", // curly quotes
  "†‡•…‰", // dagger, bullet, ellipsis, permille
  "‹›«»", // angle quotes
  "€™→↗↑↓←", // euro, tm, arrows
].join("");

// Pin the axes we never vary, clamp the weight axis to what the UI uses.
const variationAxes = {
  wght: { min: 100, max: 800 },
  wdth: { min: 100, max: 100, default: 100 },
  opsz: { min: 28, max: 28, default: 28 },
};

const FONTS = [
  { src: "fonts-src/SF-Pro.woff2", out: "public/fonts/SF-Pro.woff2", name: "SF Pro" },
];

async function fileSize(p) {
  try {
    return (await stat(p)).size;
  } catch {
    return 0;
  }
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;

for (const { src, out, name } of FONTS) {
  const srcPath = resolve(root, src);
  const outPath = resolve(root, out);
  const before = await fileSize(outPath);

  const buf = await readFile(srcPath);
  const subset = await subsetFont(buf, codePoints, {
    targetFormat: "woff2",
    variationAxes,
  });
  await writeFile(outPath, subset);

  console.log(
    `[fonts] ${name}: ${out}  ${kb(before)} -> ${kb(subset.length)}  (source ${kb(buf.length)})`,
  );
}
