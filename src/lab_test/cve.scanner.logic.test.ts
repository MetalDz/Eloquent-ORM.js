import fs from "fs";
import os from "os";
import path from "path";
import { CveScanner } from "../core/security/CveScanner.js";
import { OsvScanner } from "../core/security/OsvScanner.js";
import { SourceScanner } from "../core/security/SourceScanner.js";
import { cveCheck, maskCveId } from "../cli/commands/cveCheck.js";

jest.mock("chalk", () => ({
  __esModule: true,
  default: new Proxy(
    (value: unknown): string => String(value ?? ""),
    {
      get: () => (value: unknown): string => String(value ?? ""),
      apply: (_target, _thisArg, args: unknown[]) => String(args[0] ?? ""),
    },
  ),
}));

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as unknown as Response;
}

function makeFetch(handler: (url: string, init?: RequestInit) => Response): typeof fetch {
  return (async (input: unknown, init?: RequestInit) => {
    const url = typeof input === "string" ? input : String(input);
    return handler(url, init);
  }) as unknown as typeof fetch;
}

describe("CveScanner", () => {
  test("lookupCve parses a CVE.org record and builds a CVE.org link", async () => {
    const fetchImpl = makeFetch((url) => {
      expect(url).toBe("https://cveawg.mitre.org/api/cve/CVE-2021-44228");
      return jsonResponse({
        cveMetadata: { cveId: "CVE-2021-44228" },
        datePublished: "2021-12-10T00:00:00Z",
        containers: {
          cna: {
            descriptions: [{ lang: "en", value: "Log4Shell remote code execution." }],
            metrics: [{ cvssV3_1: { baseScore: 10.0 } }],
          },
        },
      });
    });

    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0 });
    const finding = await scanner.lookupCve("cve-2021-44228");

    expect(finding).not.toBeNull();
    expect(finding?.cveId).toBe("CVE-2021-44228");
    expect(finding?.severity).toBe("CRITICAL");
    expect(finding?.summary).toBe("Log4Shell remote code execution.");
    expect(finding?.source).toBe("cve.org");
    expect(finding?.url).toBe("https://www.cve.org/CVERecord?id=CVE-2021-44228");
  });

  test("lookupCve rejects an invalid CVE ID", async () => {
    const scanner = new CveScanner({ fetchImpl: makeFetch(() => jsonResponse({})) });
    await expect(scanner.lookupCve("not-a-cve")).rejects.toThrow("Invalid CVE ID");
  });

  test("searchByName uses CVE.org search when credentials are configured", async () => {
    const fetchImpl = makeFetch((url, init) => {
      expect(url).toContain("https://cveawg.mitre.org/api/cve?keyword=lodash");
      const headers = (init?.headers ?? {}) as Record<string, string>;
      expect(headers["CVE-API-USER"]).toBe("user");
      expect(headers["CVE-API-SECRET"]).toBe("secret");
      return jsonResponse({
        vulnerabilities: [
          {
            cve: {
              cveMetadata: { cveId: "CVE-2021-23337" },
              containers: {
                cna: {
                  descriptions: [{ lang: "en", value: "Command injection in lodash." }],
                  metrics: [{ cvssV3_1: { baseScore: 7.2 } }],
                },
              },
            },
          },
        ],
      });
    });

    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0,
      cveOrgUser: "user",
      cveOrgSecret: "secret",
    });
    expect(scanner.hasCveOrgCredentials).toBe(true);

    const findings = await scanner.searchByName("lodash", "production");
    expect(findings).toHaveLength(1);
    expect(findings[0].cveId).toBe("CVE-2021-23337");
    expect(findings[0].severity).toBe("HIGH");
    expect(findings[0].source).toBe("cve.org");
  });

  test("searchByName falls back to NVD when no CVE.org credentials are set", async () => {
    const fetchImpl = makeFetch((url) => {
      expect(url).toContain("https://services.nvd.nist.gov/rest/json/cves/2.0");
      expect(url).toContain("keywordSearch=lodash");
      return jsonResponse({
        vulnerabilities: [
          {
            cve: {
              id: "CVE-2021-23337",
              published: "2021-02-15T00:00:00Z",
              descriptions: [{ lang: "en", value: "Command injection in lodash." }],
              metrics: { cvssMetricV31: [{ cvssData: { baseScore: 7.2 } }] },
            },
          },
        ],
      });
    });

    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0 });
    expect(scanner.hasCveOrgCredentials).toBe(false);

    const findings = await scanner.searchByName("lodash", "production");
    expect(findings).toHaveLength(1);
    expect(findings[0].cveId).toBe("CVE-2021-23337");
    expect(findings[0].severity).toBe("HIGH");
    expect(findings[0].source).toBe("nvd");
    expect(findings[0].url).toBe("https://www.cve.org/CVERecord?id=CVE-2021-23337");
  });

  test("placeholder CVE.org credentials are ignored and fall back to NVD", async () => {
    const fetchImpl = makeFetch((url) => {
      expect(url).toContain("https://services.nvd.nist.gov/rest/json/cves/2.0");
      return jsonResponse({ vulnerabilities: [] });
    });

    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0,
      cveOrgUser: "your-cve-api-user",
      cveOrgSecret: "your-cve-api-secret",
    });
    expect(scanner.hasCveOrgCredentials).toBe(false);

    const findings = await scanner.searchByName("lodash", "production");
    expect(findings).toHaveLength(0);
  });

  test("retries NVD requests on HTTP 429", async () => {
    let calls = 0;
    const fetchImpl = makeFetch(() => {
      calls += 1;
      if (calls === 1) {
        return {
          ok: false,
          status: 429,
          headers: { get: () => null },
          json: async () => ({}),
        } as unknown as Response;
      }
      return jsonResponse({ vulnerabilities: [] });
    });

    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0, maxRetries: 1 });
    const findings = await scanner.searchByName("lodash", "production");
    expect(findings).toHaveLength(0);
    expect(calls).toBe(2);
  });

  test("scanManifest classifies production and development dependencies", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cve-scan-"));
    const manifestPath = path.join(tmpDir, "package.json");
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({
        dependencies: { lodash: "^4.17.0" },
        devDependencies: { jest: "^30.0.0" },
      }),
    );

    const fetchImpl = makeFetch((url) => {
      if (url.includes("keywordSearch=lodash")) {
        return jsonResponse({
          vulnerabilities: [
            {
              cve: {
                id: "CVE-2021-23337",
                descriptions: [{ lang: "en", value: "lodash issue" }],
                metrics: { cvssMetricV31: [{ cvssData: { baseScore: 7.2 } }] },
              },
            },
          ],
        });
      }
      return jsonResponse({ vulnerabilities: [] });
    });

    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0 });
    const summary = await scanner.scanManifest(manifestPath, true);

    expect(summary.scanned).toBe(2);
    expect(summary.findings).toHaveLength(1);
    expect(summary.findings[0].kind).toBe("production");
    expect(summary.findings[0].packageName).toBe("lodash");

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("scanManifest with includeDev=false skips devDependencies", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cve-scan-"));
    const manifestPath = path.join(tmpDir, "package.json");
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({
        dependencies: { lodash: "^4.17.0" },
        devDependencies: { jest: "^30.0.0" },
      }),
    );

    const fetchImpl = makeFetch(() => jsonResponse({ vulnerabilities: [] }));
    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0 });
    const summary = await scanner.scanManifest(manifestPath, false);

    expect(summary.scanned).toBe(1);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("scanManifest with includeProd=false scans only devDependencies", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cve-scan-"));
    const manifestPath = path.join(tmpDir, "package.json");
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({
        dependencies: { lodash: "^4.17.0" },
        devDependencies: { jest: "^30.0.0" },
      }),
    );

    const fetchImpl = makeFetch(() => jsonResponse({ vulnerabilities: [] }));
    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0 });
    const summary = await scanner.scanManifest(manifestPath, true, false);

    expect(summary.scanned).toBe(1);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("scanInfrastructure checks arbitrary names", async () => {
    const fetchImpl = makeFetch((url) => {
      expect(url).toContain("keywordSearch=nginx");
      return jsonResponse({
        vulnerabilities: [
          {
            cve: {
              id: "CVE-2021-23017",
              descriptions: [{ lang: "en", value: "nginx resolver issue" }],
              metrics: { cvssMetricV31: [{ cvssData: { baseScore: 7.7 } }] },
            },
          },
        ],
      });
    });

    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0 });
    const summary = await scanner.scanInfrastructure(["nginx"]);

    expect(summary.scanned).toBe(1);
    expect(summary.findings).toHaveLength(1);
    expect(summary.findings[0].kind).toBe("infrastructure");
    expect(summary.findings[0].packageName).toBe("nginx");
  });

  test("scanManifest records per-package errors without throwing", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cve-scan-"));
    const manifestPath = path.join(tmpDir, "package.json");
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ dependencies: { broken: "^1.0.0" } }),
    );

    const fetchImpl = makeFetch(() => jsonResponse({}, false, 500));
    const scanner = new CveScanner({ fetchImpl, nvdDelayMs: 0 });
    const summary = await scanner.scanManifest(manifestPath, true);

    expect(summary.findings).toHaveLength(0);
    expect(summary.errors).toHaveLength(1);
    expect(summary.errors[0]).toContain("broken");

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});

describe("cve:check CLI command", () => {
  const originalFetch = globalThis.fetch;
  const originalExitCode = process.exitCode;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    process.exitCode = originalExitCode;
    jest.restoreAllMocks();
  });

  test("maskCveId masks the numeric part of a CVE ID", () => {
    expect(maskCveId("CVE-2021-44228")).toBe("CVE-2021-*****");
    expect(maskCveId("CVE-2021-23337")).toBe("CVE-2021-*****");
    expect(maskCveId("garbage")).toBe("CVE-****-****");
  });

  test("cveCheck masks CVE IDs by default and shows details with --details", async () => {
    globalThis.fetch = makeFetch((url) => {
      if (url.includes("keywordSearch=lodash")) {
        return jsonResponse({
          vulnerabilities: [
            {
              cve: {
                id: "CVE-2021-23337",
                descriptions: [{ lang: "en", value: "lodash issue" }],
                metrics: { cvssMetricV31: [{ cvssData: { baseScore: 7.2 } }] },
              },
            },
          ],
        });
      }
      return jsonResponse({ vulnerabilities: [] });
    });

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cve-cli-"));
    const manifestPath = path.join(tmpDir, "package.json");
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ dependencies: { lodash: "^4.17.0" } }),
    );

    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    await cveCheck({ manifest: manifestPath, engine: "nvd" });
    const maskedOut = logSpy.mock.calls.flat().join(" ");
    expect(maskedOut).toContain("CVE-2021-*****");
    expect(maskedOut).not.toContain("CVE-2021-23337");
    expect(maskedOut).not.toContain("lodash issue");
    expect(process.exitCode).toBe(1);

    logSpy.mockClear();
    process.exitCode = originalExitCode;

    await cveCheck({ manifest: manifestPath, engine: "nvd", details: true });
    const detailOut = logSpy.mock.calls.flat().join(" ");
    expect(detailOut).toContain("CVE-2021-23337");
    expect(detailOut).toContain("lodash issue");
    expect(detailOut).toContain("https://www.cve.org/CVERecord?id=CVE-2021-23337");

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("cveCheck --json redacts CVE IDs unless --details is set", async () => {
    globalThis.fetch = makeFetch((url) => {
      if (url.includes("keywordSearch=lodash")) {
        return jsonResponse({
          vulnerabilities: [
            {
              cve: {
                id: "CVE-2021-23337",
                descriptions: [{ lang: "en", value: "lodash issue" }],
                metrics: { cvssMetricV31: [{ cvssData: { baseScore: 7.2 } }] },
              },
            },
          ],
        });
      }
      return jsonResponse({ vulnerabilities: [] });
    });

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cve-cli-"));
    const manifestPath = path.join(tmpDir, "package.json");
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ dependencies: { lodash: "^4.17.0" } }),
    );

    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    await cveCheck({ manifest: manifestPath, engine: "nvd", json: true });
    const maskedJson = logSpy.mock.calls.flat().join(" ");
    expect(maskedJson).toContain("CVE-2021-*****");
    expect(maskedJson).not.toContain("CVE-2021-23337");

    logSpy.mockClear();
    await cveCheck({ manifest: manifestPath, engine: "nvd", json: true, details: true });
    const detailJson = logSpy.mock.calls.flat().join(" ");
    expect(detailJson).toContain("CVE-2021-23337");

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});

describe("OsvScanner", () => {
  test("queryPackage returns version-aware findings with CVE alias", async () => {
    const fetchImpl = makeFetch((url, init) => {
      expect(url).toBe("https://api.osv.dev/v1/query");
      const body = JSON.parse(String(init?.body ?? "{}"));
      expect(body.package).toEqual({ ecosystem: "npm", name: "lodash" });
      expect(body.version).toBe("4.17.20");
      return jsonResponse({
        vulns: [
          {
            id: "GHSA-35jh-r3h4-6jhm",
            aliases: ["CVE-2021-23337"],
            summary: "Command injection in lodash",
            severity: [{ type: "CVSS_V3", score: "CVSS:3.1/AV:N/AC:L/PR:H/UI:N/S:U/C:H/I:H/A:H" }],
          },
        ],
      });
    });

    const scanner = new OsvScanner({ fetchImpl });
    const findings = await scanner.queryPackage("lodash", "4.17.20", "production");
    expect(findings).toHaveLength(1);
    expect(findings[0].id).toBe("GHSA-35jh-r3h4-6jhm");
    expect(findings[0].cveId).toBe("CVE-2021-23337");
    expect(findings[0].severity).toBe("HIGH");
    expect(findings[0].url).toBe("https://osv.dev/vulnerability/GHSA-35jh-r3h4-6jhm");
  });

  test("scanLockfile reads installed versions and skips dev when excluded", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "osv-scan-"));
    const lockPath = path.join(tmpDir, "package-lock.json");
    fs.writeFileSync(
      lockPath,
      JSON.stringify({
        lockfileVersion: 3,
        packages: {
          "": { name: "demo" },
          "node_modules/lodash": { version: "4.17.20" },
          "node_modules/jest": { version: "30.0.0", dev: true },
        },
      }),
    );

    const fetchImpl = makeFetch((url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}"));
      if (body.package.name === "lodash") {
        return jsonResponse({
          vulns: [{ id: "GHSA-35jh-r3h4-6jhm", aliases: ["CVE-2021-23337"], summary: "x" }],
        });
      }
      return jsonResponse({ vulns: [] });
    });

    const scanner = new OsvScanner({ fetchImpl });
    const summary = await scanner.scanLockfile(lockPath, false, true);
    expect(summary.scanned).toBe(1);
    expect(summary.findings).toHaveLength(1);
    expect(summary.findings[0].packageName).toBe("lodash");

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});

describe("SourceScanner", () => {
  test("detects built-in patterns and classifies scope", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sast-scan-"));
    fs.mkdirSync(path.join(tmpDir, "src"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, "src", "app.ts"),
      'const q = "SELECT * FROM users WHERE id = " + userId;\nconst x = eval(input);\n',
    );
    fs.writeFileSync(
      path.join(tmpDir, "src", "app.test.ts"),
      'const password = "supersecret123";\n',
    );

    const scanner = new SourceScanner({
      rootDir: tmpDir,
      useSemgrep: false,
    });
    const summary = await scanner.scan();
    expect(summary.filesScanned).toBe(2);
    const rules = summary.findings.map((f) => f.ruleId);
    expect(rules).toContain("sql-injection-concat");
    expect(rules).toContain("eval-usage");
    expect(rules).toContain("hardcoded-secret");
    const prod = summary.findings.find((f) => f.ruleId === "sql-injection-concat");
    expect(prod?.scope).toBe("production");
    const dev = summary.findings.find((f) => f.ruleId === "hardcoded-secret");
    expect(dev?.scope).toBe("development");

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("includeProd=false skips src/ files", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sast-scan-"));
    fs.mkdirSync(path.join(tmpDir, "src"), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, "src", "app.ts"), "eval(x);\n");
    fs.writeFileSync(path.join(tmpDir, "script.js"), "eval(y);\n");

    const scanner = new SourceScanner({
      rootDir: tmpDir,
      includeProd: false,
      useSemgrep: false,
    });
    const summary = await scanner.scan();
    expect(summary.filesScanned).toBe(1);
    expect(summary.findings.every((f) => f.scope === "development")).toBe(true);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("requireSemgrep=true throws when semgrep is missing (blocking)", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sast-scan-"));
    fs.mkdirSync(path.join(tmpDir, "src"), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, "src", "app.ts"), "eval(x);\n");

    const scanner = new SourceScanner({
      rootDir: tmpDir,
      useSemgrep: true,
      requireSemgrep: true,
      execImpl: async () => {
        throw new Error("spawn semgrep ENOENT");
      },
    });
    await expect(scanner.scan()).rejects.toThrow(/Semgrep is required/);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("requireSemgrep=false records error instead of throwing", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sast-scan-"));
    fs.mkdirSync(path.join(tmpDir, "src"), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, "src", "app.ts"), "eval(x);\n");

    const scanner = new SourceScanner({
      rootDir: tmpDir,
      useSemgrep: true,
      requireSemgrep: false,
      execImpl: async () => {
        throw new Error("spawn semgrep ENOENT");
      },
    });
    const summary = await scanner.scan();
    expect(summary.errors.some((e) => e.includes("semgrep"))).toBe(true);
    expect(summary.engines).not.toContain("semgrep");

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("requireSemgrep=true returns semgrep findings when present", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sast-scan-"));
    fs.mkdirSync(path.join(tmpDir, "src"), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, "src", "app.ts"), "eval(x);\n");

    const scanner = new SourceScanner({
      rootDir: tmpDir,
      useSemgrep: true,
      requireSemgrep: true,
      execImpl: async () => ({
        stdout: JSON.stringify({
          results: [
            {
              check_id: "js-sql-injection-concat",
              path: path.join(tmpDir, "src", "app.ts"),
              start: { line: 1 },
              extra: { message: "SQL injection", severity: "ERROR" },
            },
          ],
        }),
        stderr: "",
      }),
    });
    const summary = await scanner.scan();
    expect(summary.engines).toContain("semgrep");
    expect(summary.findings.some((f) => f.engine === "semgrep")).toBe(true);
    expect(summary.findings.find((f) => f.engine === "semgrep")?.ruleId).toBe(
      "js-sql-injection-concat",
    );

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
