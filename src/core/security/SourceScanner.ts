/**
 * Source code vulnerability scanner (SAST).
 *
 * Two engines:
 *  1. Built-in pattern scanner — fast, no external tools. Detects common
 *     issues: SQL injection via string concatenation, hardcoded secrets,
 *     eval/Function usage, path traversal, insecure crypto, XSS sinks.
 *  2. Semgrep integration — runs Semgrep with a curated SQL-injection
 *     ruleset (see `rules/semgrep-sqli.yml`) for deterministic, deeper
 *     analysis. When `requireSemgrep` is set, Semgrep is a hard dependency:
 *     if it is missing or fails, the scan throws (blocking) instead of
 *     silently degrading to built-in patterns only.
 *
 * Scope: production code lives in `src/`; everything else (tests, scripts,
 * docs) is treated as development scope.
 */

export type SourceSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type SourceFinding = {
  ruleId: string;
  severity: SourceSeverity;
  file: string;
  line: number;
  message: string;
  snippet: string;
  scope: "production" | "development";
  engine: "builtin" | "semgrep";
};

export type SourceScanSummary = {
  filesScanned: number;
  findings: SourceFinding[];
  errors: string[];
  engines: string[];
};

export type SourceScannerOptions = {
  /** Root directory to scan. Defaults to process.cwd(). */
  rootDir?: string;
  /** Include development scope (tests, scripts, etc.). Defaults to true. */
  includeDev?: boolean;
  /** Include production scope (src/). Defaults to true. */
  includeProd?: boolean;
  /** Use Semgrep when available. Defaults to true. */
  useSemgrep?: boolean;
  /**
   * Make Semgrep a hard dependency. When true and `useSemgrep` is true, a
   * missing or failing Semgrep throws (blocking) instead of degrading to
   * built-in patterns only. Defaults to false.
   */
  requireSemgrep?: boolean;
  /** Injectable exec for tests. */
  execImpl?: (command: string, args: string[]) => Promise<{ stdout: string; stderr: string }>;
};

type Rule = {
  id: string;
  severity: SourceSeverity;
  message: string;
  pattern: RegExp;
  /** Optional: only match when the line also matches this. */
  unless?: RegExp;
};

const RULES: Rule[] = [
  {
    id: "sql-injection-concat",
    severity: "CRITICAL",
    message: "Possible SQL injection: query built with string concatenation or template interpolation.",
    pattern: /(?:SELECT|INSERT|UPDATE|DELETE|WHERE)\b[^;\n]*(?:\+\s*[a-zA-Z_$]|\$\{)/i,
  },
  {
    id: "eval-usage",
    severity: "HIGH",
    message: "Use of eval() or new Function() can execute arbitrary code.",
    pattern: /\b(?:eval\s*\(|new\s+Function\s*\()/,
  },
  {
    id: "hardcoded-secret",
    severity: "HIGH",
    message: "Possible hardcoded secret (password, token, API key).",
    pattern: /(?:password|passwd|secret|api[_-]?key|token|private[_-]?key)\s*[:=]\s*["'][^"']{6,}["']/i,
    unless: /(?:process\.env|example|placeholder|your[-_]|change[-_]?me|xxx)/i,
  },
  {
    id: "path-traversal",
    severity: "HIGH",
    message: "Possible path traversal: user input used in a filesystem path.",
    pattern: /(?:readFile|writeFile|createReadStream|createWriteStream|unlink|rmSync|readdirSync)\s*\([^)]*(?:\+|`\$\{)/,
  },
  {
    id: "insecure-crypto",
    severity: "MEDIUM",
    message: "Weak cryptographic algorithm (MD5/SHA1) or insecure random.",
    pattern: /(?:createHash\s*\(\s*["'](?:md5|sha1)["']|Math\.random\s*\(\s*\)\s*[^;]*(?:token|secret|password|key))/i,
  },
  {
    id: "xss-innerhtml",
    severity: "HIGH",
    message: "Possible XSS: untrusted value assigned to innerHTML or dangerouslySetInnerHTML.",
    pattern: /(?:innerHTML\s*=|dangerouslySetInnerHTML)/,
  },
  {
    id: "command-injection",
    severity: "CRITICAL",
    message: "Possible command injection: exec/spawn called with interpolated input.",
    pattern: /(?:exec|execSync|spawn|spawnSync)\s*\([^)]*(?:\+|`\$\{)/,
  },
  {
    id: "insecure-tls",
    severity: "MEDIUM",
    message: "TLS certificate verification disabled.",
    pattern: /rejectUnauthorized\s*:\s*false/,
  },
];

const SOURCE_EXTENSIONS = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts",
]);

const IGNORED_DIRS = new Set([
  "node_modules", "dist", "esm", "build", "coverage", ".git", ".next", "out",
]);

function isProductionPath(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, "/");
  if (!normalized.startsWith("src/")) return false;
  if (normalized.startsWith("src/lab_test/") || normalized.startsWith("src/test/")) return false;
  if (/\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(normalized)) return false;
  return true;
}

/** Files that define the scanner's own rules must not be scanned. */
function isScannerDefinition(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, "/");
  return normalized.endsWith("core/security/SourceScanner.ts");
}

function walkFiles(dir: string, rootDir: string, out: string[]): void {
  const fs = require("fs") as typeof import("fs");
  const path = require("path") as typeof import("path");
  let entries: import("fs").Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walkFiles(path.join(dir, entry.name), rootDir, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (SOURCE_EXTENSIONS.has(ext)) {
        out.push(path.join(dir, entry.name));
      }
    }
  }
}

function scanFileBuiltin(
  filePath: string,
  relativePath: string,
  scope: "production" | "development",
): SourceFinding[] {
  const fs = require("fs") as typeof import("fs");
  let content: string;
  try {
    content = fs.readFileSync(filePath, "utf8");
  } catch {
    return [];
  }
  const lines = content.split(/\r?\n/);
  const findings: SourceFinding[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const rule of RULES) {
      if (!rule.pattern.test(line)) continue;
      if (rule.unless && rule.unless.test(line)) continue;
      findings.push({
        ruleId: rule.id,
        severity: rule.severity,
        file: relativePath,
        line: i + 1,
        message: rule.message,
        snippet: line.trim().slice(0, 160),
        scope,
        engine: "builtin",
      });
    }
  }
  return findings;
}

async function runSemgrep(
  rootDir: string,
  execImpl: (command: string, args: string[]) => Promise<{ stdout: string; stderr: string }>,
  requireSemgrep: boolean,
): Promise<{ findings: SourceFinding[]; error?: string }> {
  try {
    const { stdout } = await execImpl("semgrep", [
      "--json",
      "--quiet",
      "--config",
      rulesetPath(),
      rootDir,
    ]);
    const parsed = JSON.parse(stdout) as { results?: Array<Record<string, unknown>> };
    const results = parsed.results ?? [];
    const findings: SourceFinding[] = [];
    for (const result of results) {
      const path = typeof result.path === "string" ? result.path : "";
      const start = result.start as Record<string, unknown> | undefined;
      const line = typeof start?.line === "number" ? start.line : 0;
      const extra = result.extra as Record<string, unknown> | undefined;
      const message = typeof extra?.message === "string" ? extra.message : "";
      const severityRaw = typeof extra?.severity === "string" ? extra.severity.toUpperCase() : "MEDIUM";
      const severity: SourceSeverity =
        severityRaw === "ERROR" ? "HIGH" : severityRaw === "WARNING" ? "MEDIUM" : "LOW";
      const checkId = typeof result.check_id === "string" ? result.check_id : "semgrep";
      const relative = path.replace(rootDir, "").replace(/^[\\/]/, "").replace(/\\/g, "/");
      findings.push({
        ruleId: checkId,
        severity,
        file: relative,
        line,
        message,
        snippet: "",
        scope: isProductionPath(relative) ? "production" : "development",
        engine: "semgrep",
      });
    }
    return { findings };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (requireSemgrep) {
      throw new Error(
        `Semgrep is required for a guaranteed source scan but could not run: ${message}. ` +
          `Install it (e.g. \`pip install semgrep\` or \`npm i -g semgrep\`) or pass --no-semgrep to use built-in patterns only.`,
      );
    }
    return {
      findings: [],
      error: message,
    };
  }
}

function rulesetPath(): string {
  const path = require("path") as typeof import("path");
  return path.join(__dirname, "rules", "semgrep-sqli.yml");
}

export class SourceScanner {
  private readonly rootDir: string;
  private readonly includeDev: boolean;
  private readonly includeProd: boolean;
  private readonly useSemgrep: boolean;
  private readonly requireSemgrep: boolean;
  private readonly execImpl: (command: string, args: string[]) => Promise<{ stdout: string; stderr: string }>;

  constructor(options: SourceScannerOptions = {}) {
    this.rootDir = options.rootDir ?? process.cwd();
    this.includeDev = options.includeDev ?? true;
    this.includeProd = options.includeProd ?? true;
    this.useSemgrep = options.useSemgrep ?? true;
    this.requireSemgrep = options.requireSemgrep ?? false;
    this.execImpl = options.execImpl ?? defaultExec;
  }

  async scan(): Promise<SourceScanSummary> {
    const path = require("path") as typeof import("path");
    const files: string[] = [];
    walkFiles(this.rootDir, this.rootDir, files);

    const findings: SourceFinding[] = [];
    const errors: string[] = [];
    const engines: string[] = ["builtin"];
    let filesScanned = 0;

    for (const filePath of files) {
      const relative = path.relative(this.rootDir, filePath).replace(/\\/g, "/");
      if (isScannerDefinition(relative)) continue;
      const scope: "production" | "development" = isProductionPath(relative) ? "production" : "development";
      if (scope === "production" && !this.includeProd) continue;
      if (scope === "development" && !this.includeDev) continue;
      filesScanned += 1;
      findings.push(...scanFileBuiltin(filePath, relative, scope));
    }

    if (this.useSemgrep) {
      const semgrep = await runSemgrep(this.rootDir, this.execImpl, this.requireSemgrep);
      if (semgrep.error) {
        errors.push(`semgrep: ${semgrep.error}`);
      } else {
        engines.push("semgrep");
        for (const finding of semgrep.findings) {
          if (finding.scope === "production" && !this.includeProd) continue;
          if (finding.scope === "development" && !this.includeDev) continue;
          findings.push(finding);
        }
      }
    }

    return { filesScanned, findings, errors, engines };
  }
}

async function defaultExec(
  command: string,
  args: string[],
): Promise<{ stdout: string; stderr: string }> {
  const { execFile } = await import("child_process");
  return new Promise((resolve, reject) => {
    execFile(command, args, { maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        reject(error);
        return;
      }
      resolve({ stdout: String(stdout), stderr: String(stderr) });
    });
  });
}
