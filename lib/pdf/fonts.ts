import "server-only";
import { Font } from "@react-pdf/renderer";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";

let registered = false;

const FONT_DIR = resolve(process.cwd(), "data", "fonts");
const SRC_DIR = resolve(
  process.cwd(),
  "node_modules",
  "@fontsource",
  "roboto",
  "files",
);

const SOURCES = [
  { src: "roboto-cyrillic-400-normal.woff", dst: "Roboto-Regular.woff", weight: 400 },
  { src: "roboto-cyrillic-700-normal.woff", dst: "Roboto-Bold.woff", weight: 700 },
];

function copyOnce() {
  if (!existsSync(FONT_DIR)) mkdirSync(FONT_DIR, { recursive: true });
  for (const f of SOURCES) {
    const target = resolve(FONT_DIR, f.dst);
    if (existsSync(target)) continue;
    const src = resolve(SRC_DIR, f.src);
    if (!existsSync(src)) {
      throw new Error(`Font source not found: ${src}`);
    }
    writeFileSync(target, readFileSync(src));
  }
}

export function ensureFontsRegistered(): void {
  if (registered) return;

  try {
    copyOnce();
    Font.register({
      family: "Roboto",
      fonts: [
        { src: resolve(FONT_DIR, "Roboto-Regular.woff"), fontWeight: 400 },
        { src: resolve(FONT_DIR, "Roboto-Bold.woff"), fontWeight: 700 },
      ],
    });
    Font.registerHyphenationCallback((word) => [word]);
    registered = true;
  } catch (e) {
    console.error("Font registration failed:", e);
  }
}
