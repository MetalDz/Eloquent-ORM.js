"use strict";
/**
 * Copy the curated Semgrep ruleset (YAML) into the CommonJS build output so
 * the runtime `rulesetPath()` (which resolves relative to `__dirname`) can
 * find it. `tsc` only emits compiled `.js`/`.d.ts` files, so non-code assets
 * must be copied explicitly.
 */
const fs = require("fs");
const path = require("path");

const srcDir = path.join(__dirname, "..", "src", "core", "security", "rules");
const outDir = path.join(__dirname, "..", "dist", "core", "security", "rules");

if (!fs.existsSync(srcDir)) {
  console.error("copy-security-rules: source rules dir not found:", srcDir);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

let copied = 0;
for (const entry of fs.readdirSync(srcDir)) {
  const src = path.join(srcDir, entry);
  if (!fs.statSync(src).isFile()) continue;
  fs.copyFileSync(src, path.join(outDir, entry));
  copied += 1;
}

console.log(`copy-security-rules: copied ${copied} file(s) to ${outDir}`);
