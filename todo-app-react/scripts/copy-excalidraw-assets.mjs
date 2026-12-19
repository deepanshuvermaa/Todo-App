#!/usr/bin/env node
/**
 * Copies Excalidraw's fonts into public/excalidraw-assets/fonts so canvases
 * render (and work offline in the PWA) without loading fonts from a CDN.
 * Run automatically before dev/build (see MERGE.md, step 2):
 *   "predev": "node scripts/copy-excalidraw-assets.mjs",
 *   "prebuild": "node scripts/copy-excalidraw-assets.mjs"
 */
import { cpSync, existsSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
// The package's main entry is dist/prod/index.js; fonts sit next to it.
const prodDir = path.dirname(require.resolve("@excalidraw/excalidraw"));
const source = path.join(prodDir, "fonts");
const target = path.resolve(process.cwd(), "public/excalidraw-assets/fonts");

if (!existsSync(source)) {
  console.error(`[copy-excalidraw-assets] fonts not found at ${source}`);
  process.exit(1);
}
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
console.log(`[copy-excalidraw-assets] copied fonts to ${path.relative(process.cwd(), target)}`);
