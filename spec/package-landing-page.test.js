const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const rootDir = path.resolve(__dirname, "..");
const siteDir = path.join(rootDir, "site");

test("package landing page exposes the package install and canonical destinations", () => {
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const docsIndex = fs.readFileSync(path.join(rootDir, "docs", "index.mdx"), "utf8");
  const securityPolicy = fs.readFileSync(path.join(rootDir, "SECURITY.md"), "utf8");
  const readme = fs.readFileSync(path.join(rootDir, "README.md"), "utf8");

  assert.match(html, /@alpha\.consultings\/eloquent-orm\.js/);
  assert.match(html, /npm install @alpha\.consultings\/eloquent-orm\.js/);
  assert.match(html, /https:\/\/www\.npmjs\.com\/package\/@alpha\.consultings\/eloquent-orm\.js/);
  assert.match(html, /https:\/\/alphaconsultings\.mintlify\.app\/getting-started\/quick-start/);
  assert.match(html, /https:\/\/github\.com\/MetalDz\/Eloquent-ORM\.js/);
  assert.match(html, /Appointment\.useTransaction\(tx\)/);
  assert.match(docsIndex, /https:\/\/metaldz\.github\.io\/Eloquent-ORM\.js\//);
  assert.match(readme, /https:\/\/metaldz\.github\.io\/Eloquent-ORM\.js\//);
  assert.match(securityPolicy, /uploads only `site\/`/);
});

test("page assets exist and the layout supports small screens and reduced motion", () => {
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(siteDir, "styles.css"), "utf8");
  const localAssets = Array.from(
    html.matchAll(/(?:href|src)="\.\/([^"]+)"/g),
    (match) => match[1],
  );

  assert.ok(localAssets.length > 0);
  for (const asset of localAssets) {
    assert.ok(fs.existsSync(path.join(siteDir, asset)), `Missing site asset: ${asset}`);
  }
  assert.match(html, /aria-live="polite"/);
  assert.match(css, /@media/);
  assert.match(css, /prefers-reduced-motion/);
});

test("code showcase includes the supplied models, migrations, and service/controller patterns", () => {
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const script = fs.readFileSync(path.join(siteDir, "script.js"), "utf8");

  assert.match(html, /role="tablist"/);
  assert.match(html, /data-code-tab="transaction"/);
  assert.match(html, /data-code-tab="models"/);
  assert.match(html, /data-code-tab="migrations"/);
  assert.match(html, /data-code-tab="service"/);
  assert.match(html, /data-code-tab="mongodb"/);
  assert.match(html, /relation: "belongsToMany"/);
  assert.match(html, /Comment\.commentable -> morphTo\(Commentable\)/);
  assert.match(html, /"commentable_type" VARCHAR\(255\) NOT NULL/);
  assert.match(html, /"post_user_pivot"/);
  assert.equal((html.match(/CREATE TABLE IF NOT EXISTS "post_user_pivot"/g) || []).length, 1);
  assert.match(html, /AppointmentEvent\.useTransaction\(tx\)/);
  assert.match(html, /LedgerEntry\.useTransaction\(tx\)/);
  assert.match(html, /return User\.find\(id\);/);
  assert.match(html, /res\.status\(404\)\.json/);
  assert.match(html, /data-code-toggle/);
  assert.match(html, /aria-live="polite"/);
  assert.match(script, /pauseDuration = 2600/);
  assert.match(script, /prefers-reduced-motion/);
  assert.match(script, /visibilitychange/);
  assert.match(script, /ArrowRight/);
});

test("npm site:dev script serves only the local static site", () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
  const serverPath = path.join(rootDir, "scripts", "serve-site.cjs");
  const serverScript = fs.readFileSync(serverPath, "utf8");

  assert.equal(packageJson.scripts["site:dev"], "node scripts/serve-site.cjs");
  assert.match(serverScript, /const host = "127\.0\.0\.1"/);
  assert.match(serverScript, /path\.resolve\(siteDirectory, requestedPath\)/);
  assert.match(serverScript, /path\.relative\(siteDirectory, filePath\)/);
  assert.match(serverScript, /request\.method !== "GET"/);
});

test("copy control provides clipboard feedback and GitHub Pages deploys the static site", () => {
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const script = fs.readFileSync(path.join(siteDir, "script.js"), "utf8");
  const workflow = fs.readFileSync(
    path.join(rootDir, ".github", "workflows", "pages.yml"),
    "utf8",
  );

  assert.match(html, /data-copy-command/);
  assert.match(script, /navigator\.clipboard\.writeText/);
  assert.match(script, /Copy failed/);
  assert.match(workflow, /branches:\s*\[\s*ai_master\s*\]/);
  assert.match(workflow, /actions\/upload-pages-artifact@v3/);
  assert.match(workflow, /path:\s*site/);
});
