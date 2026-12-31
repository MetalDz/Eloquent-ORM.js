/**
 * CVE scanner core.
 *
 * Integrates with the CVE.org CVE Services API (https://cveawg.mitre.org/api)
 * to act as a "scan guard" for the package and for user infrastructure.
 *
 * Access model (CVE Services API v2.9):
 *  - GET /api/cve/{id}  -> public, no auth. Retrieves a single CVE record.
 *  - GET /api/cve       -> search/filter. Requires Secretariat or Bulk Download
 *                          credentials (CVE_API_USER / CVE_API_SECRET).
 *  - GET /api/cve_count -> public, no auth.
 *
 * When no CVE.org credentials are configured, the scanner falls back to the
 * public NVD API (https://services.nvd.nist.gov/rest/json/cves/2.0) for
 * keyword search, then resolves each candidate CVE ID against CVE.org so the
 * authoritative record and link always come from CVE.org.
 */

export type CveDependencyKind = "production" | "development";

export type CveSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";

export type CveFinding = {
  cveId: string;
  packageName: string;
  /** "production" or "development" dependency, or "infrastructure" for --name checks. */
  kind: CveDependencyKind | "infrastructure";
  severity: CveSeverity;
  summary: string;
  published: string | null;
  source: "cve.org" | "nvd";
  url: string;
};

export type CveScanSummary = {
  scanned: number;
  findings: CveFinding[];
  errors: string[];
  source: "cve.org" | "nvd";
};

export type CveScannerOptions = {
  /** Base URL for the CVE.org CVE Services API. Defaults to https://cveawg.mitre.org/api. */
  cveOrgBaseUrl?: string;
  /** Base URL for the NVD API. Defaults to https://services.nvd.nist.gov/rest/json/cves/2.0. */
  nvdBaseUrl?: string;
  /** CVE.org CVE Services username (CVE_API_USER). */
  cveOrgUser?: string;
  /** CVE.org CVE Services secret (CVE_API_SECRET). */
  cveOrgSecret?: string;
  /** Injectable fetch for tests. Defaults to globalThis.fetch. */
  fetchImpl?: typeof fetch;
  /** Timeout in ms for each HTTP request. Defaults to 10000. */
  timeoutMs?: number;
  /** Delay in ms between NVD requests to respect the public rate limit. Defaults to 6500. */
  nvdDelayMs?: number;
  /** Max retries on HTTP 429/503. Defaults to 2. */
  maxRetries?: number;
};


const DEFAULT_CVE_ORG_BASE = process.env.CVE_ORG_BASE_URL || "https://cveawg.mitre.org/api";
const DEFAULT_NVD_BASE = process.env.NVD_BASE_URL || "https://services.nvd.nist.gov/rest/json/cves/2.0";


function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRealCredential(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Ignore common placeholder values from .env templates.
  if (/^(your[-_ ]|change[-_ ]?me|replace[-_ ]?me|placeholder|example|xxx+)/i.test(trimmed)) {
    return false;
  }
  return true;
}

function normalizePackageName(name: string): string {
  // Strip npm scope (e.g. "@alpha.consultings/eloquent-orm.js" -> "eloquent-orm.js")
  // and keep the last path segment, which is the most useful search keyword.
  const unscoped = name.startsWith("@") ? name.split("/").slice(1).join("/") : name;
  return unscoped;
}

function severityFromCvss(cvss: unknown): CveSeverity {
  if (!cvss || typeof cvss !== "object") return "UNKNOWN";
  const record = cvss as Record<string, unknown>;
  const baseScore = record.baseScore ?? record.base_score;
  if (typeof baseScore !== "number") return "UNKNOWN";
  if (baseScore >= 9.0) return "CRITICAL";
  if (baseScore >= 7.0) return "HIGH";
  if (baseScore >= 4.0) return "MEDIUM";
  if (baseScore > 0) return "LOW";
  return "UNKNOWN";
}

function extractCveOrgSeverity(record: Record<string, unknown>): CveSeverity {
  const containers = record.containers as Record<string, unknown> | undefined;
  if (!containers) return "UNKNOWN";
  const cna = containers.cna as Record<string, unknown> | undefined;
  if (!cna) return "UNKNOWN";
  const metrics = cna.metrics;
  if (Array.isArray(metrics)) {
    for (const metric of metrics) {
      if (!metric || typeof metric !== "object") continue;
      const m = metric as Record<string, unknown>;
      const cvssV3 = m.cvssV3_1 ?? m.cvssV3_0 ?? m.cvssV4_0;
      if (cvssV3 && typeof cvssV3 === "object") {
        const severity = severityFromCvss(cvssV3 as Record<string, unknown>);
        if (severity !== "UNKNOWN") return severity;
      }
    }
  }
  return "UNKNOWN";
}

function extractCveOrgSummary(record: Record<string, unknown>): string {
  const containers = record.containers as Record<string, unknown> | undefined;
  if (!containers) return "";
  const cna = containers.cna as Record<string, unknown> | undefined;
  if (!cna) return "";
  const descriptions = cna.descriptions;
  if (Array.isArray(descriptions)) {
    const en = descriptions.find(
      (d) =>
        d &&
        typeof d === "object" &&
        (d as Record<string, unknown>).lang === "en",
    );
    if (en && typeof en === "object") {
      const value = (en as Record<string, unknown>).value;
      if (typeof value === "string") return value;
    }
  }
  return "";
}

function extractNvdSeverity(vuln: Record<string, unknown>): CveSeverity {
  const metrics = vuln.metrics as Record<string, unknown> | undefined;
  if (!metrics) return "UNKNOWN";
  const cvssV31 = metrics.cvssMetricV31;
  if (Array.isArray(cvssV31) && cvssV31[0]) {
    const data = (cvssV31[0] as Record<string, unknown>).cvssData as
      | Record<string, unknown>
      | undefined;
    if (data) return severityFromCvss(data);
  }
  const cvssV30 = metrics.cvssMetricV30;
  if (Array.isArray(cvssV30) && cvssV30[0]) {
    const data = (cvssV30[0] as Record<string, unknown>).cvssData as
      | Record<string, unknown>
      | undefined;
    if (data) return severityFromCvss(data);
  }
  return "UNKNOWN";
}

function extractNvdSummary(vuln: Record<string, unknown>): string {
  const descriptions = vuln.descriptions;
  if (Array.isArray(descriptions)) {
    const en = descriptions.find(
      (d) =>
        d &&
        typeof d === "object" &&
        (d as Record<string, unknown>).lang === "en",
    );
    if (en && typeof en === "object") {
      const value = (en as Record<string, unknown>).value;
      if (typeof value === "string") return value;
    }
  }
  return "";
}

export class CveScanner {
  private readonly cveOrgBaseUrl: string;
  private readonly nvdBaseUrl: string;
  private readonly cveOrgUser?: string;
  private readonly cveOrgSecret?: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly nvdDelayMs: number;
  private readonly maxRetries: number;
  private lastNvdRequestAt = 0;

  constructor(options: CveScannerOptions = {}) {
    this.cveOrgBaseUrl = options.cveOrgBaseUrl ?? DEFAULT_CVE_ORG_BASE;
    this.nvdBaseUrl = options.nvdBaseUrl ?? DEFAULT_NVD_BASE;
    this.cveOrgUser = options.cveOrgUser;
    this.cveOrgSecret = options.cveOrgSecret;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.timeoutMs = options.timeoutMs ?? 10000;
    this.nvdDelayMs = options.nvdDelayMs ?? 6500;
    this.maxRetries = options.maxRetries ?? 2;
  }

  /** True when CVE.org search credentials are configured (non-placeholder). */
  get hasCveOrgCredentials(): boolean {
    return isRealCredential(this.cveOrgUser) && isRealCredential(this.cveOrgSecret);
  }

  private async requestJson(
    url: string,
    headers: Record<string, string> = {},
  ): Promise<unknown> {
    const isNvd = url.startsWith(this.nvdBaseUrl);
    let attempt = 0;
    for (;;) {
      if (isNvd && this.nvdDelayMs > 0) {
        const wait = this.lastNvdRequestAt + this.nvdDelayMs - Date.now();
        if (wait > 0) await sleep(wait);
        this.lastNvdRequestAt = Date.now();
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const response = await this.fetchImpl(url, {
          headers,
          signal: controller.signal,
        });
        if (response.ok) {
          return await response.json();
        }
        if ((response.status === 429 || response.status === 503) && attempt < this.maxRetries) {
          attempt += 1;
          const retryAfter = Number(response.headers?.get?.("retry-after"));
          const backoff = Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : this.nvdDelayMs * attempt;
          await sleep(backoff);
          continue;
        }
        throw new Error(`HTTP ${response.status} from ${url}`);
      } finally {
        clearTimeout(timer);
      }
    }
  }

  private cveOrgHeaders(): Record<string, string> {
    if (this.hasCveOrgCredentials) {
      return {
        "CVE-API-USER": this.cveOrgUser as string,
        "CVE-API-SECRET": this.cveOrgSecret as string,
      };
    }
    return {};
  }

  /**
   * Look up a single CVE record by ID from CVE.org (public endpoint).
   */
  async lookupCve(cveId: string): Promise<CveFinding | null> {
    const id = cveId.trim().toUpperCase();
    if (!/^CVE-\d{4}-\d{4,}$/.test(id)) {
      throw new Error(`Invalid CVE ID: ${cveId}`);
    }
    const url = `${this.cveOrgBaseUrl}/cve/${id}`;
    const data = await this.requestJson(url, this.cveOrgHeaders());
    if (!data || typeof data !== "object") return null;
    const record = data as Record<string, unknown>;
    return {
      cveId: id,
      packageName: id,
      kind: "infrastructure",
      severity: extractCveOrgSeverity(record),
      summary: extractCveOrgSummary(record),
      published:
        typeof record.datePublished === "string" ? record.datePublished : null,
      source: "cve.org",
      url: `https://www.cve.org/CVERecord?id=${id}`,
    };
  }

  /**
   * Search CVE.org for records matching a keyword. Requires credentials.
   */
  private async searchCveOrg(
    keyword: string,
  ): Promise<Record<string, unknown>[]> {
    const params = new URLSearchParams({ keyword });
    const url = `${this.cveOrgBaseUrl}/cve?${params.toString()}`;
    const data = await this.requestJson(url, this.cveOrgHeaders());
    if (!data || typeof data !== "object") return [];
    const records = (data as Record<string, unknown>).vulnerabilities;
    if (!Array.isArray(records)) return [];
    return records
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const cve = (entry as Record<string, unknown>).cve;
        return cve && typeof cve === "object"
          ? (cve as Record<string, unknown>)
          : null;
      })
      .filter((r): r is Record<string, unknown> => r !== null);
  }

  /**
   * Search the public NVD API for CVEs matching a keyword.
   */
  private async searchNvd(
    keyword: string,
  ): Promise<Record<string, unknown>[]> {
    const params = new URLSearchParams({
      keywordSearch: keyword,
      resultsPerPage: "20",
    });
    const url = `${this.nvdBaseUrl}?${params.toString()}`;
    const data = await this.requestJson(url);
    if (!data || typeof data !== "object") return [];
    const vulns = (data as Record<string, unknown>).vulnerabilities;
    if (!Array.isArray(vulns)) return [];
    return vulns
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const cve = (entry as Record<string, unknown>).cve;
        return cve && typeof cve === "object"
          ? (cve as Record<string, unknown>)
          : null;
      })
      .filter((r): r is Record<string, unknown> => r !== null);
  }

  /**
   * Search for CVEs matching a package/infrastructure name.
   * Uses CVE.org search when credentials are present, otherwise NVD.
   */
  async searchByName(
    name: string,
    kind: CveDependencyKind | "infrastructure",
  ): Promise<CveFinding[]> {
    const keyword = normalizePackageName(name);
    const findings: CveFinding[] = [];

    if (this.hasCveOrgCredentials) {
      const records = await this.searchCveOrg(keyword);
      for (const record of records) {
        const cveId =
          typeof record.cveMetadata === "object" &&
          record.cveMetadata &&
          typeof (record.cveMetadata as Record<string, unknown>).cveId ===
            "string"
            ? ((record.cveMetadata as Record<string, unknown>).cveId as string)
            : "";
        if (!cveId) continue;
        findings.push({
          cveId,
          packageName: name,
          kind,
          severity: extractCveOrgSeverity(record),
          summary: extractCveOrgSummary(record),
          published:
            typeof record.datePublished === "string"
              ? record.datePublished
              : null,
          source: "cve.org",
          url: `https://www.cve.org/CVERecord?id=${cveId}`,
        });
      }
      return findings;
    }

    const vulns = await this.searchNvd(keyword);
    for (const vuln of vulns) {
      const cveId =
        typeof vuln.id === "string"
          ? vuln.id
          : typeof vuln.cveId === "string"
            ? vuln.cveId
            : "";
      if (!cveId) continue;
      findings.push({
        cveId,
        packageName: name,
        kind,
        severity: extractNvdSeverity(vuln),
        summary: extractNvdSummary(vuln),
        published:
          typeof vuln.published === "string" ? vuln.published : null,
        source: "nvd",
        url: `https://www.cve.org/CVERecord?id=${cveId}`,
      });
    }
    return findings;
  }

  /**
   * Scan a package.json manifest for known CVEs in its dependencies.
   *
   * @param manifestPath Path to package.json. Defaults to ./package.json.
   * @param includeDev When true (default), also scans devDependencies.
   */
  async scanManifest(
    manifestPath = "package.json",
    includeDev = true,
    includeProd = true,
  ): Promise<CveScanSummary> {
    const fs = await import("fs");
    const raw = fs.readFileSync(manifestPath, "utf8");
    const manifest = JSON.parse(raw) as Record<string, unknown>;
    const deps = manifest.dependencies as Record<string, string> | undefined;
    const devDeps = manifest.devDependencies as
      | Record<string, string>
      | undefined;

    const targets: Array<{ name: string; kind: CveDependencyKind }> = [];
    if (includeProd && deps) {
      for (const name of Object.keys(deps)) {
        targets.push({ name, kind: "production" });
      }
    }
    if (includeDev && devDeps) {
      for (const name of Object.keys(devDeps)) {
        targets.push({ name, kind: "development" });
      }
    }

    const findings: CveFinding[] = [];
    const errors: string[] = [];
    for (const target of targets) {
      try {
        const matches = await this.searchByName(target.name, target.kind);
        findings.push(...matches);
      } catch (error) {
        errors.push(
          `${target.name}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return {
      scanned: targets.length,
      findings,
      errors,
      source: this.hasCveOrgCredentials ? "cve.org" : "nvd",
    };
  }

  /**
   * Check arbitrary infrastructure names (e.g. "nginx", "postgresql").
   */
  async scanInfrastructure(names: string[]): Promise<CveScanSummary> {
    const findings: CveFinding[] = [];
    const errors: string[] = [];
    for (const name of names) {
      try {
        const matches = await this.searchByName(name, "infrastructure");
        findings.push(...matches);
      } catch (error) {
        errors.push(
          `${name}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    return {
      scanned: names.length,
      findings,
      errors,
      source: this.hasCveOrgCredentials ? "cve.org" : "nvd",
    };
  }
}
