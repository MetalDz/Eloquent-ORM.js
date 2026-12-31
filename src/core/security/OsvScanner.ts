/**
 * OSV.dev version-aware dependency scanner.
 *
 * OSV.dev (https://osv.dev) is a free, public, version-aware vulnerability
 * database that aggregates GitHub Advisory, NVD, and ecosystem-specific
 * sources. Unlike keyword search, it answers "is THIS installed version
 * affected?" by matching the exact version against the advisory ranges.
 *
 * API: POST https://api.osv.dev/v1/query
 *   body: { package: { ecosystem: "npm", name: "lodash" }, version: "4.17.20" }
 *   response: { vulns: [ { id, summary, details, aliases, severity, affected, ... } ] }
 *
 * No authentication is required.
 */

export type OsvSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";

export type OsvFinding = {
  /** OSV ID (e.g. GHSA-xxxx or CVE-xxxx). */
  id: string;
  /** CVE alias when the advisory has one. */
  cveId: string | null;
  packageName: string;
  version: string;
  kind: "production" | "development";
  severity: OsvSeverity;
  summary: string;
  url: string;
};

export type OsvScanSummary = {
  scanned: number;
  findings: OsvFinding[];
  errors: string[];
};

export type OsvScannerOptions = {
  /** Base URL for the OSV API. Defaults to https://api.osv.dev/v1. */
  baseUrl?: string;
  /** Injectable fetch for tests. Defaults to globalThis.fetch. */
  fetchImpl?: typeof fetch;
  /** Timeout in ms per request. Defaults to 10000. */
  timeoutMs?: number;
  /** Delay in ms between requests. Defaults to 0 (OSV has generous limits). */
  delayMs?: number;
  /** Max retries on HTTP 429/503. Defaults to 2. */
  maxRetries?: number;
};

const DEFAULT_OSV_BASE = "https://api.osv.dev/v1";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function severityFromOsv(vuln: Record<string, unknown>): OsvSeverity {
  // OSV severity entries: [{ type: "CVSS_V3", score: "CVSS:3.1/..." }]
  const severity = vuln.severity;
  if (Array.isArray(severity)) {
    for (const entry of severity) {
      if (!entry || typeof entry !== "object") continue;
      const score = (entry as Record<string, unknown>).score;
      if (typeof score !== "string") continue;
      const parsed = parseCvssScore(score);
      if (parsed !== "UNKNOWN") return parsed;
    }
  }
  // Fall back to database_specific.severity (e.g. "HIGH").
  const db = vuln.database_specific;
  if (db && typeof db === "object") {
    const sev = (db as Record<string, unknown>).severity;
    if (typeof sev === "string") {
      const upper = sev.toUpperCase();
      if (upper === "CRITICAL" || upper === "HIGH" || upper === "MEDIUM" || upper === "LOW") {
        return upper;
      }
    }
  }
  return "UNKNOWN";
}

function parseCvssScore(score: string): OsvSeverity {
  // Extract the base score from a CVSS vector string, e.g.
  // "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H" has no numeric score,
  // so we approximate from the vector when no numeric score is present.
  const numeric = /(\d+\.\d+)$/.exec(score);
  if (numeric) {
    const value = Number(numeric[1]);
    if (value >= 9.0) return "CRITICAL";
    if (value >= 7.0) return "HIGH";
    if (value >= 4.0) return "MEDIUM";
    if (value > 0) return "LOW";
  }
  // Approximate from vector: count high-impact metrics.
  const hasHigh = /[CH]:H/.test(score);
  const hasLow = /[CH]:L/.test(score);
  if (hasHigh && hasLow) return "HIGH";
  if (hasHigh) return "HIGH";
  if (hasLow) return "MEDIUM";
  return "UNKNOWN";
}

function extractCveAlias(vuln: Record<string, unknown>): string | null {
  const aliases = vuln.aliases;
  if (Array.isArray(aliases)) {
    for (const alias of aliases) {
      if (typeof alias === "string" && /^CVE-\d{4}-\d{4,}$/i.test(alias)) {
        return alias.toUpperCase();
      }
    }
  }
  const id = vuln.id;
  if (typeof id === "string" && /^CVE-\d{4}-\d{4,}$/i.test(id)) {
    return id.toUpperCase();
  }
  return null;
}

export class OsvScanner {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly delayMs: number;
  private readonly maxRetries: number;
  private lastRequestAt = 0;

  constructor(options: OsvScannerOptions = {}) {
    this.baseUrl = options.baseUrl ?? DEFAULT_OSV_BASE;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.timeoutMs = options.timeoutMs ?? 10000;
    this.delayMs = options.delayMs ?? 0;
    this.maxRetries = options.maxRetries ?? 2;
  }

  private async postJson(
    url: string,
    body: unknown,
  ): Promise<unknown> {
    let attempt = 0;
    for (;;) {
      if (this.delayMs > 0) {
        const wait = this.lastRequestAt + this.delayMs - Date.now();
        if (wait > 0) await sleep(wait);
        this.lastRequestAt = Date.now();
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const response = await this.fetchImpl(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        if (response.ok) {
          return await response.json();
        }
        if ((response.status === 429 || response.status === 503) && attempt < this.maxRetries) {
          attempt += 1;
          await sleep(this.delayMs * attempt || 1000 * attempt);
          continue;
        }
        throw new Error(`HTTP ${response.status} from ${url}`);
      } finally {
        clearTimeout(timer);
      }
    }
  }

  /**
   * Query OSV for a single package at a specific version.
   */
  async queryPackage(
    name: string,
    version: string,
    kind: "production" | "development",
  ): Promise<OsvFinding[]> {
    const url = `${this.baseUrl}/query`;
    const data = await this.postJson(url, {
      package: { ecosystem: "npm", name },
      version,
    });
    if (!data || typeof data !== "object") return [];
    const vulns = (data as Record<string, unknown>).vulns;
    if (!Array.isArray(vulns)) return [];
    const findings: OsvFinding[] = [];
    for (const entry of vulns) {
      if (!entry || typeof entry !== "object") continue;
      const vuln = entry as Record<string, unknown>;
      const id = typeof vuln.id === "string" ? vuln.id : "";
      if (!id) continue;
      const cveId = extractCveAlias(vuln);
      findings.push({
        id,
        cveId,
        packageName: name,
        version,
        kind,
        severity: severityFromOsv(vuln),
        summary: typeof vuln.summary === "string" ? vuln.summary : "",
        url: `https://osv.dev/vulnerability/${id}`,
      });
    }
    return findings;
  }

  /**
   * Scan a package-lock.json (v2/v3) for vulnerable installed versions.
   */
  async scanLockfile(
    lockfilePath = "package-lock.json",
    includeDev = true,
    includeProd = true,
  ): Promise<OsvScanSummary> {
    const fs = await import("fs");
    const raw = fs.readFileSync(lockfilePath, "utf8");
    const lock = JSON.parse(raw) as Record<string, unknown>;
    const packages = lock.packages as Record<string, Record<string, unknown>> | undefined;
    if (!packages) {
      return { scanned: 0, findings: [], errors: ["No packages map in lockfile (need lockfileVersion 2+)."] };
    }

    const targets: Array<{ name: string; version: string; kind: "production" | "development" }> = [];
    for (const [key, meta] of Object.entries(packages)) {
      if (!key || key === "") continue;
      const name = key.replace(/^node_modules\//, "");
      if (!name || name.includes("node_modules/")) continue;
      const version = typeof meta.version === "string" ? meta.version : "";
      if (!version) continue;
      const isDev = meta.dev === true;
      if (isDev && !includeDev) continue;
      if (!isDev && !includeProd) continue;
      targets.push({ name, version, kind: isDev ? "development" : "production" });
    }

    const findings: OsvFinding[] = [];
    const errors: string[] = [];
    for (const target of targets) {
      try {
        const matches = await this.queryPackage(target.name, target.version, target.kind);
        findings.push(...matches);
      } catch (error) {
        errors.push(
          `${target.name}@${target.version}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    return { scanned: targets.length, findings, errors };
  }
}
