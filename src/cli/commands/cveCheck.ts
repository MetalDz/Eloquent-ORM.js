import chalk from "chalk";
import {
  CveScanner,
  type CveFinding,
  type CveScanSummary,
} from "../../core/security/CveScanner.js";
import { OsvScanner, type OsvFinding } from "../../core/security/OsvScanner.js";
import { SourceScanner, type SourceFinding } from "../../core/security/SourceScanner.js";

export type CveCheckOptions = {
  /** Scan production dependencies only. */
  prod?: boolean;
  /** Scan development dependencies only. */
  dev?: boolean;
  /** Infrastructure/product names to check (e.g. nginx, postgresql). */
  name?: string[];
  /** Direct CVE IDs to look up (e.g. CVE-2021-44228). */
  cve?: string[];
  /** Path to package.json. Defaults to ./package.json. */
  manifest?: string;
  /** Path to package-lock.json. Defaults to ./package-lock.json. */
  lockfile?: string;
  /** Emit machine-readable JSON. */
  json?: boolean;
  /** Show full CVE ID, summary, and link (default: masked/redacted). */
  details?: boolean;
  /** Dependency engine: osv (version-aware, default), nvd (keyword), or both. */
  engine?: "osv" | "nvd" | "both";
  /** Scan source code (SAST). */
  source?: boolean;
  /** Root directory for source scan. Defaults to process.cwd(). */
  path?: string;
  /** Disable Semgrep integration (built-in patterns only). */
  noSemgrep?: boolean;
  /** Require Semgrep for the source scan; fail (exit non-zero) if missing. */
  requireSemgrep?: boolean;
};

/**
 * Mask a CVE ID so the output proves a CVE exists without handing out the
 * exact identifier. e.g. "CVE-2021-44228" -> "CVE-2021-*****".
 */
export function maskCveId(cveId: string): string {
  const match = /^(CVE-\d{4})-(\d+)$/i.exec(cveId.trim());
  if (!match) return "CVE-****-****";
  return `${match[1]}-${"*".repeat(match[2].length)}`;
}

function severityColor(severity: string): (text: string) => string {
  switch (severity) {
    case "CRITICAL":
      return chalk.bgRed.white;
    case "HIGH":
      return chalk.red;
    case "MEDIUM":
      return chalk.yellow;
    case "LOW":
      return chalk.cyan;
    default:
      return chalk.gray;
  }
}

function printCveFindings(findings: CveFinding[], details: boolean): void {
  if (findings.length === 0) {
    console.log(chalk.green("  No known CVEs found."));
    return;
  }
  for (const finding of findings) {
    const color = severityColor(finding.severity);
    const code = details ? finding.cveId : maskCveId(finding.cveId);
    console.log(
      `  ${color(`[${finding.severity}]`)} ${chalk.bold(code)} ` +
        `${chalk.gray(`(${finding.kind})`)} ${finding.packageName}`,
    );
    if (details) {
      if (finding.summary) {
        console.log(`    ${finding.summary}`);
      }
      console.log(`    ${chalk.blue(finding.url)}`);
    }
  }
  if (!details) {
    console.log(
      chalk.gray(
        "  (CVE IDs are masked. Re-run with --details to show full IDs, summaries, and links.)",
      ),
    );
  }
}

function printCveSummary(
  label: string,
  summary: CveScanSummary,
  details: boolean,
): void {
  console.log(chalk.bold(`\n${label}`));
  console.log(
    `  scanned: ${summary.scanned}, findings: ${summary.findings.length}, ` +
      `source: ${summary.source}`,
  );
  printCveFindings(summary.findings, details);
  if (summary.errors.length > 0) {
    console.log(chalk.yellow(`  errors (${summary.errors.length}):`));
    for (const error of summary.errors) {
      console.log(chalk.yellow(`    - ${error}`));
    }
  }
}

function printOsvFindings(findings: OsvFinding[], details: boolean): void {
  if (findings.length === 0) {
    console.log(chalk.green("  No known vulnerabilities found."));
    return;
  }
  for (const finding of findings) {
    const color = severityColor(finding.severity);
    const code = details
      ? finding.cveId ?? finding.id
      : finding.cveId
        ? maskCveId(finding.cveId)
        : finding.id;
    console.log(
      `  ${color(`[${finding.severity}]`)} ${chalk.bold(code)} ` +
        `${chalk.gray(`(${finding.kind})`)} ${finding.packageName}@${finding.version}`,
    );
    if (details) {
      if (finding.summary) {
        console.log(`    ${finding.summary}`);
      }
      console.log(`    ${chalk.blue(finding.url)}`);
    }
  }
  if (!details) {
    console.log(
      chalk.gray(
        "  (CVE IDs are masked. Re-run with --details to show full IDs, summaries, and links.)",
      ),
    );
  }
}

function printSourceFindings(findings: SourceFinding[], details: boolean): void {
  if (findings.length === 0) {
    console.log(chalk.green("  No source code issues found."));
    return;
  }
  for (const finding of findings) {
    const color = severityColor(finding.severity);
    console.log(
      `  ${color(`[${finding.severity}]`)} ${chalk.bold(finding.ruleId)} ` +
        `${chalk.gray(`(${finding.scope}/${finding.engine})`)} ` +
        `${finding.file}:${finding.line}`,
    );
    if (details) {
      console.log(`    ${finding.message}`);
      if (finding.snippet) {
        console.log(`    ${chalk.gray(finding.snippet)}`);
      }
    }
  }
  if (!details) {
    console.log(
      chalk.gray(
        "  (Run with --details to show messages and code snippets.)",
      ),
    );
  }
}

export async function cveCheck(options: CveCheckOptions = {}): Promise<void> {
  const scanner = new CveScanner({
    cveOrgUser: process.env.CVE_API_USER,
    cveOrgSecret: process.env.CVE_API_SECRET,
  });
  const osv = new OsvScanner();
  const sourceScanner = new SourceScanner({
    rootDir: options.path ?? process.cwd(),
    includeDev: !options.prod,
    includeProd: !options.dev,
    useSemgrep: !options.noSemgrep,
    requireSemgrep: options.requireSemgrep ?? false,
  });

  const engine = options.engine ?? "osv";
  const results: Array<{ label: string; summary: CveScanSummary }> = [];
  const osvResults: Array<{ label: string; summary: { scanned: number; findings: OsvFinding[]; errors: string[] } }> = [];
  const sourceResults: Array<{ label: string; summary: { filesScanned: number; findings: SourceFinding[]; errors: string[]; engines: string[] } }> = [];

  const hasExplicitTargets =
    (options.name && options.name.length > 0) ||
    (options.cve && options.cve.length > 0);

  const includeProd = !options.dev;
  const includeDev = !options.prod;

  if (!hasExplicitTargets) {
    if (engine === "osv" || engine === "both") {
      const summary = await osv.scanLockfile(
        options.lockfile ?? "package-lock.json",
        includeDev,
        includeProd,
      );
      osvResults.push({
        label: options.prod
          ? "Dependency scan (production, OSV version-aware)"
          : options.dev
            ? "Dependency scan (development, OSV version-aware)"
            : "Dependency scan (production + development, OSV version-aware)",
        summary,
      });
    }
    if (engine === "nvd" || engine === "both") {
      const summary = await scanner.scanManifest(
        options.manifest ?? "package.json",
        includeDev,
        includeProd,
      );
      results.push({
        label: options.prod
          ? "Dependency scan (production, NVD keyword)"
          : options.dev
            ? "Dependency scan (development, NVD keyword)"
            : "Dependency scan (production + development, NVD keyword)",
        summary,
      });
    }
  }

  if (options.name && options.name.length > 0) {
    const summary = await scanner.scanInfrastructure(options.name);
    results.push({ label: "Infrastructure scan", summary });
  }

  if (options.cve && options.cve.length > 0) {
    const findings: CveFinding[] = [];
    const errors: string[] = [];
    for (const id of options.cve) {
      try {
        const finding = await scanner.lookupCve(id);
        if (finding) findings.push(finding);
      } catch (error) {
        errors.push(
          `${id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    results.push({
      label: "CVE lookup",
      summary: {
        scanned: options.cve.length,
        findings,
        errors,
        source: "cve.org",
      },
    });
  }

  if (options.source) {
    try {
      const summary = await sourceScanner.scan();
      sourceResults.push({ label: "Source code scan (SAST)", summary });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(chalk.red(`\nSource code scan failed: ${message}`));
      process.exitCode = 1;
      return;
    }
  }

  if (options.json) {
    const payload = {
      dependencies: osvResults.map((r) => ({
        label: r.label,
        summary: {
          ...r.summary,
          findings: options.details
            ? r.summary.findings
            : r.summary.findings.map((f) => ({
                id: f.id,
                cveId: f.cveId ? maskCveId(f.cveId) : null,
                packageName: f.packageName,
                version: f.version,
                kind: f.kind,
                severity: f.severity,
              })),
        },
      })),
      cve: results.map((r) => ({
        label: r.label,
        summary: {
          ...r.summary,
          findings: options.details
            ? r.summary.findings
            : r.summary.findings.map((f) => ({
                cveId: maskCveId(f.cveId),
                packageName: f.packageName,
                kind: f.kind,
                severity: f.severity,
                source: f.source,
              })),
        },
      })),
      source: sourceResults.map((r) => ({
        label: r.label,
        summary: {
          ...r.summary,
          findings: options.details
            ? r.summary.findings
            : r.summary.findings.map((f) => ({
                ruleId: f.ruleId,
                severity: f.severity,
                file: f.file,
                line: f.line,
                scope: f.scope,
                engine: f.engine,
              })),
        },
      })),
    };
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  console.log(chalk.bold("cve:check"));
  if (engine !== "osv" && !scanner.hasCveOrgCredentials) {
    console.log(
      chalk.gray(
        "  CVE.org search credentials not set (CVE_API_USER/CVE_API_SECRET); " +
          "using public NVD search with CVE.org links.",
      ),
    );
  }
  for (const result of osvResults) {
    console.log(chalk.bold(`\n${result.label}`));
    console.log(
      `  scanned: ${result.summary.scanned}, findings: ${result.summary.findings.length}`,
    );
    printOsvFindings(result.summary.findings, Boolean(options.details));
    if (result.summary.errors.length > 0) {
      console.log(chalk.yellow(`  errors (${result.summary.errors.length}):`));
      for (const error of result.summary.errors) {
        console.log(chalk.yellow(`    - ${error}`));
      }
    }
  }
  for (const result of results) {
    printCveSummary(result.label, result.summary, Boolean(options.details));
  }
  for (const result of sourceResults) {
    console.log(chalk.bold(`\n${result.label}`));
    console.log(
      `  files: ${result.summary.filesScanned}, findings: ${result.summary.findings.length}, ` +
        `engines: ${result.summary.engines.join(", ")}`,
    );
    printSourceFindings(result.summary.findings, Boolean(options.details));
    if (result.summary.errors.length > 0) {
      console.log(chalk.yellow(`  errors (${result.summary.errors.length}):`));
      for (const error of result.summary.errors) {
        console.log(chalk.yellow(`    - ${error}`));
      }
    }
  }

  const totalFindings =
    osvResults.reduce((sum, r) => sum + r.summary.findings.length, 0) +
    results.reduce((sum, r) => sum + r.summary.findings.length, 0) +
    sourceResults.reduce((sum, r) => sum + r.summary.findings.length, 0);
  if (totalFindings > 0) {
    process.exitCode = 1;
  }
}
