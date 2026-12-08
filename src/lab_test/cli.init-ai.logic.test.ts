import fs from "fs";
import os from "os";
import path from "path";
import {
  detectAiInitProjectDefaults,
  initAiProject,
  parseAiInitDrivers,
  runAiInitWizard,
  writeAiProjectContext,
  type AiProjectInitAnswers,
} from "../cli/commands/initAi.js";

describe("AI project initialization", () => {
  let projectDir: string;

  beforeEach(() => {
    projectDir = fs.mkdtempSync(path.join(os.tmpdir(), "eloquent-ai-init-"));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterEach(() => {
    fs.rmSync(projectDir, { recursive: true, force: true });
  });

  const answers: AiProjectInitAnswers = {
    projectName: "clinic-app",
    projectPurpose: "Schedule appointments for local clinics",
    coreFeatures: ["appointment booking", "patient records"],
    framework: "Express and TypeScript",
    architecture: "DDD",
    uiDesignSystem: "Tailwind CSS",
    drivers: ["pg", "mongo"],
    testFramework: "Jest",
  };

  test("parses supported driver choices and rejects unknown drivers", () => {
    expect(parseAiInitDrivers("pg, mongo, pg")).toEqual(["pg", "mongo"]);
    expect(parseAiInitDrivers("none")).toEqual([]);
    expect(() => parseAiInitDrivers("oracle")).toThrow(
      'Unknown driver "oracle".',
    );
  });

  test("detects editable defaults from the existing package manifest", () => {
    fs.writeFileSync(
      path.join(projectDir, "package.json"),
      JSON.stringify({
        name: "gps-app",
        scripts: { test: "vitest run" },
        dependencies: {
          next: "^15.0.0",
          react: "^19.0.0",
          tailwindcss: "^4.0.0",
          pg: "^8.0.0",
        },
        devDependencies: { typescript: "^5.0.0", vitest: "^3.0.0" },
      }),
      "utf8",
    );

    expect(detectAiInitProjectDefaults(projectDir)).toEqual({
      projectName: "gps-app",
      framework: "Next.js, TypeScript",
      uiDesignSystem: "Tailwind CSS",
      drivers: ["pg"],
      testFramework: "npm test (vitest run)",
      detectedFromPackageJson: true,
    });
  });

  test("reports a malformed package manifest instead of silently guessing", () => {
    fs.writeFileSync(path.join(projectDir, "package.json"), "{ invalid", "utf8");

    expect(() => detectAiInitProjectDefaults(projectDir)).toThrow(
      "package.json is invalid JSON",
    );
  });

  test("validates package shape and propagates package read failures", () => {
    for (const contents of ["null", "[]"]) {
      fs.writeFileSync(path.join(projectDir, "package.json"), contents, "utf8");
      expect(() => detectAiInitProjectDefaults(projectDir)).toThrow(
        "must contain a JSON object",
      );
    }

    const readFile = jest.spyOn(fs, "readFileSync");
    for (const failure of [
      null,
      "read failure",
      {},
      Object.assign(new Error("bad code"), { code: 7 }),
      Object.assign(new Error("permission denied"), { code: "EACCES" }),
    ]) {
      readFile.mockImplementationOnce(() => {
        throw failure;
      });
      expect(() => detectAiInitProjectDefaults(projectDir)).toThrow();
    }
    readFile.mockRestore();

    fs.writeFileSync(path.join(projectDir, "package.json"), "{ invalid", "utf8");
    const parse = jest.spyOn(JSON, "parse").mockImplementationOnce(() => {
      throw "parse failure";
    });
    expect(() => detectAiInitProjectDefaults(projectDir)).toThrow(
      "invalid JSON (parse failure)",
    );
    parse.mockRestore();
  });

  test("detects non-Next frameworks, design systems, and package-name fallbacks", () => {
    fs.writeFileSync(
      path.join(projectDir, "package.json"),
      JSON.stringify({
        name: " ",
        dependencies: {
          "@nestjs/core": "^1",
          express: "^1",
          fastify: "^1",
          hono: "^1",
          koa: "^1",
          react: "^1",
          vue: "^1",
          svelte: "^1",
          "@angular/core": "^1",
          tailwindcss: "^1",
          "@mui/material": "^1",
          "@chakra-ui/react": "^1",
          "@mantine/core": "^1",
          bootstrap: "^1",
          typescript: "^1",
          pg: "^1",
          mysql2: "^1",
          mongodb: "^1",
          "better-sqlite3": "^1",
          memcached: "^1",
        },
        devDependencies: {
          ignored: 1,
        },
        scripts: [],
      }),
      "utf8",
    );

    expect(detectAiInitProjectDefaults(projectDir)).toEqual({
      projectName: path.basename(projectDir),
      framework:
        "NestJS, Express, Fastify, Hono, Koa, React, Vue, Svelte, Angular, TypeScript",
      uiDesignSystem:
        "Tailwind CSS, Material UI, Chakra UI, Mantine, Bootstrap",
      drivers: ["mysql", "pg", "sqlite", "mongo", "memcached"],
      testFramework: "Use the existing project test setup",
      detectedFromPackageJson: true,
    });
  });

  test.each([
    ["next", "Next.js"],
    ["typescript", "Node.js and TypeScript"],
    ["node", "Node.js"],
  ])("detects the %s framework fallback", (dependency, framework) => {
    fs.writeFileSync(
      path.join(projectDir, "package.json"),
      JSON.stringify({
        dependencies:
          dependency === "next"
            ? { next: "^1", react: "^1" }
            : dependency === "typescript"
              ? { typescript: "^1" }
              : {},
      }),
      "utf8",
    );

    expect(detectAiInitProjectDefaults(projectDir).framework).toBe(framework);
  });

  test("uses the current directory when no project path is supplied", () => {
    const originalCwd = process.cwd();

    try {
      process.chdir(projectDir);
      expect(detectAiInitProjectDefaults()).toMatchObject({
        projectName: path.basename(projectDir),
        detectedFromPackageJson: false,
      });
    } finally {
      process.chdir(originalCwd);
    }
  });

  test.each([
    ["test:unit", "vitest run", "npm run test:unit (vitest run)"],
    ["test:e2e", "playwright test", "npm run test:e2e (playwright test)"],
  ])("detects the %s script", (scriptName, script, expected) => {
    fs.writeFileSync(
      path.join(projectDir, "package.json"),
      JSON.stringify({
        scripts: { test: " ", [scriptName]: script },
      }),
      "utf8",
    );

    expect(detectAiInitProjectDefaults(projectDir).testFramework).toBe(expected);
  });

  test.each([
    ["jest", "Jest"],
    ["vitest", "Vitest"],
    ["mocha", "Mocha"],
    ["ava", "AVA"],
    ["@playwright/test", "Playwright Test"],
  ])("detects the %s test runner", (runner, expected) => {
    fs.writeFileSync(
      path.join(projectDir, "package.json"),
      JSON.stringify({
        name: 7,
        dependencies: { [runner]: "^1" },
      }),
      "utf8",
    );

    expect(detectAiInitProjectDefaults(projectDir)).toMatchObject({
      projectName: path.basename(projectDir),
      testFramework: expected,
    });
  });

  test("writes project instructions, plan, and a spec directory without installing drivers", () => {
    const result = writeAiProjectContext(answers, projectDir);

    const agentInstructions = fs.readFileSync(
      path.join(projectDir, "AGENTS.md"),
      "utf8",
    );
    const projectPlan = fs.readFileSync(
      path.join(projectDir, "plan", "PROJECT_PLAN.md"),
      "utf8",
    );

    expect(result.files.map((file) => file.path)).toEqual([
      "AGENTS.md",
      path.join("plan", "PROJECT_PLAN.md"),
      path.join("spec", ".gitkeep"),
    ]);
    expect(result.specDirectoryCreated).toBe(true);
    expect(result.specPlaceholderCreated).toBe(true);
    expect(result.suggestedInstallCommand).toBe("npm install pg mongodb");
    expect(agentInstructions).toContain("Architecture pattern: DDD");
    expect(agentInstructions).toContain("plan/<task-slug>.md");
    expect(agentInstructions).toContain("spec/");
    expect(agentInstructions).toContain("<task-slug>.test.ts");
    expect(projectPlan).toContain("Schedule appointments for local clinics");
    expect(projectPlan).toContain("PostgreSQL (`pg`): package `pg`");
    expect(projectPlan).toContain("not run by this command");
    expect(fs.existsSync(path.join(projectDir, "spec", ".gitkeep"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "package.json"))).toBe(false);
  });

  test("creates spec/ without changing an existing test/ directory", () => {
    const existingTestDirectory = path.join(projectDir, "test");
    const existingTestFile = path.join(existingTestDirectory, "existing.test.ts");
    fs.mkdirSync(existingTestDirectory);
    fs.writeFileSync(existingTestFile, "existing test", "utf8");

    writeAiProjectContext(answers, projectDir);

    expect(fs.readFileSync(existingTestFile, "utf8")).toBe("existing test");
    expect(fs.existsSync(path.join(projectDir, "spec", ".gitkeep"))).toBe(true);
  });

  test("updates only the managed section when rerun and preserves existing instructions", () => {
    const agentPath = path.join(projectDir, "AGENTS.md");
    fs.writeFileSync(agentPath, "# Existing project rules\n\nKeep these rules.\n", "utf8");

    writeAiProjectContext(answers, projectDir);
    const updatedAnswers = { ...answers, projectPurpose: "Manage clinic appointments" };
    const result = writeAiProjectContext(updatedAnswers, projectDir);
    const agentInstructions = fs.readFileSync(agentPath, "utf8");

    expect(result.files[0]?.status).toBe("updated");
    expect(agentInstructions).toContain("Keep these rules.");
    expect(agentInstructions).toContain("Purpose: Manage clinic appointments");
    expect(agentInstructions.match(/eloquent-orm:init-ai:start/g)).toHaveLength(1);
  });

  test("adds the managed section to an existing empty instructions file", () => {
    const agentPath = path.join(projectDir, "AGENTS.md");
    fs.writeFileSync(agentPath, "", "utf8");

    const result = writeAiProjectContext(answers, projectDir);

    expect(result.files[0]?.status).toBe("updated");
    expect(fs.readFileSync(agentPath, "utf8")).toContain(
      "Agent instructions for clinic-app",
    );
  });

  test("lets the user review and cancel without writing project files", async () => {
    const responses = [
      "gps-app",
      "Track fleet locations",
      "GPS updates, alerts",
      "Node.js and TypeScript",
      "DDD",
      "None",
      "pg",
      "Jest",
      "no",
    ];
    const questions: string[] = [];
    const output: string[] = [];

    await runAiInitWizard(
      async (question) => {
        questions.push(question);
        return responses.shift() ?? "";
      },
      projectDir,
      (message) => output.push(message),
    );

    expect(questions[0]).toContain("[1/8]");
    expect(questions[8]).toContain("[Review]");
    expect(output.join("\n")).toContain("Files to create or update:");
    expect(output.join("\n")).toContain("Setup cancelled. No files were changed.");
    expect(fs.readdirSync(projectDir)).toEqual([]);
  });

  test("writes only after confirmation and reports the generated files", async () => {
    const responses = [
      "gps-app",
      "Track fleet locations",
      "GPS updates, alerts",
      "Node.js and TypeScript",
      "DDD",
      "None",
      "pg",
      "Jest",
      "maybe",
      "yes",
    ];
    const questions: string[] = [];
    const output: string[] = [];

    await runAiInitWizard(
      async (question) => {
        questions.push(question);
        return responses.shift() ?? "";
      },
      projectDir,
      (message) => output.push(message),
    );

    expect(questions.filter((question) => question.includes("[Review]"))).toHaveLength(2);
    expect(output.join("\n")).toContain("Please answer yes or no.");
    expect(output.join("\n")).toContain("Setup complete:");
    expect(fs.existsSync(path.join(projectDir, "AGENTS.md"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "plan", "PROJECT_PLAN.md"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "spec", ".gitkeep"))).toBe(true);
  });

  test("preflights all managed files before writing any of them", () => {
    const agentPath = path.join(projectDir, "AGENTS.md");
    const planPath = path.join(projectDir, "plan", "PROJECT_PLAN.md");
    const originalInstructions = "# Existing instructions\n";
    fs.writeFileSync(agentPath, originalInstructions, "utf8");
    fs.mkdirSync(path.dirname(planPath), { recursive: true });
    fs.writeFileSync(
      planPath,
      "<!-- eloquent-orm:init-ai:start -->\n",
      "utf8",
    );

    expect(() => writeAiProjectContext(answers, projectDir)).toThrow(
      "Incomplete Eloquent ORM managed section",
    );
    expect(fs.readFileSync(agentPath, "utf8")).toBe(originalInstructions);
    expect(fs.existsSync(path.join(projectDir, "test"))).toBe(false);
  });

  test("normalizes blank answers, keeps existing spec files, and skips unchanged writes", () => {
    const specDirectory = path.join(projectDir, "spec");
    fs.mkdirSync(specDirectory);
    fs.writeFileSync(path.join(specDirectory, "existing.test.ts"), "keep", "utf8");
    const originalCwd = process.cwd();

    try {
      process.chdir(projectDir);
      const blankAnswers: AiProjectInitAnswers = {
        projectName: " ",
        projectPurpose: "\n",
        coreFeatures: [" ", "\n"],
        framework: "",
        architecture: " ",
        uiDesignSystem: "",
        drivers: [],
        testFramework: "",
      };
      const first = writeAiProjectContext(blankAnswers);
      const second = writeAiProjectContext(blankAnswers);
      const plan = fs.readFileSync(
        path.join(projectDir, "plan", "PROJECT_PLAN.md"),
        "utf8",
      );

      expect(first.specDirectoryCreated).toBe(false);
      expect(first.specPlaceholderCreated).toBe(false);
      expect(first.suggestedInstallCommand).toBeNull();
      expect(second.files.map((file) => file.status)).toEqual([
        "unchanged",
        "unchanged",
      ]);
      expect(plan).toContain("- To be defined with the project owner.");
      expect(plan).toContain("- No database or cache drivers selected yet.");
      expect(plan).toContain("No driver installation was requested.");
      expect(fs.readFileSync(path.join(specDirectory, "existing.test.ts"), "utf8")).toBe("keep");
      expect(fs.existsSync(path.join(specDirectory, ".gitkeep"))).toBe(false);
    } finally {
      process.chdir(originalCwd);
    }
  });

  test("rejects non-file managed paths, malformed markers, and invalid spec paths", () => {
    fs.mkdirSync(path.join(projectDir, "AGENTS.md"));
    expect(() => writeAiProjectContext(answers, projectDir)).toThrow(
      "expected a regular file",
    );
    fs.rmSync(path.join(projectDir, "AGENTS.md"), { recursive: true });

    const agentPath = path.join(projectDir, "AGENTS.md");
    for (const content of [
      "<!-- eloquent-orm:init-ai:start -->\na\n<!-- eloquent-orm:init-ai:start -->\nb\n<!-- eloquent-orm:init-ai:end -->",
      "<!-- eloquent-orm:init-ai:start -->\na\n<!-- eloquent-orm:init-ai:end -->\nb\n<!-- eloquent-orm:init-ai:end -->",
      "<!-- eloquent-orm:init-ai:end -->\na\n<!-- eloquent-orm:init-ai:start -->",
    ]) {
      fs.writeFileSync(agentPath, content, "utf8");
      expect(() => writeAiProjectContext(answers, projectDir)).toThrow(
        "Ambiguous Eloquent ORM managed section",
      );
    }

    fs.rmSync(agentPath);
    fs.writeFileSync(path.join(projectDir, "spec"), "not a directory", "utf8");
    expect(() => writeAiProjectContext(answers, projectDir)).toThrow(
      "expected a directory",
    );
  });

  test("retries invalid driver input, applies defaults, and supports empty confirmation", async () => {
    const nonErrorDriverInput = {
      trim: () => {
        throw "non-Error driver parse failure";
      },
    };
    const driverResponses: unknown[] = [
      nonErrorDriverInput,
      "oracle",
      "none",
    ];
    const ask = async (question: string) => {
      if (question.startsWith("[7/8]")) {
        return (driverResponses.shift() as string) ?? "none";
      }
      return "";
    };
    const output: string[] = [];
    const originalCwd = process.cwd();

    try {
      process.chdir(projectDir);
      await runAiInitWizard(
        ask,
        undefined,
        (message) => output.push(message),
      );
    } finally {
      process.chdir(originalCwd);
    }

    expect(output.join("\n")).toContain("non-Error driver parse failure");
    expect(output.join("\n")).toContain("Unknown driver \"oracle\".");
    expect(output.join("\n")).toContain("Setup complete:");
    expect(output.join("\n")).toContain("No driver packages were selected or installed.");
    expect(fs.existsSync(path.join(projectDir, "AGENTS.md"))).toBe(true);
  });

  test("uses detected wizard defaults and the default output handler", async () => {
    fs.writeFileSync(
      path.join(projectDir, "package.json"),
      JSON.stringify({
        name: "detected-app",
        dependencies: { pg: "^1", express: "^1" },
      }),
      "utf8",
    );
    fs.mkdirSync(path.join(projectDir, "spec"));
    fs.writeFileSync(path.join(projectDir, "spec", "existing.md"), "keep", "utf8");
    const ask = jest.fn(async (question: string, defaultValue: string) =>
      question.startsWith("[Review]") ? "y" : defaultValue,
    );
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);

    await runAiInitWizard(ask, projectDir);

    expect(log).toHaveBeenCalledWith(
      "Detected project defaults from package.json. Review or change any answer.",
    );
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining("Suggested later (not run): npm install pg"),
    );
    expect(log).toHaveBeenCalledWith(expect.stringContaining("already exists"));
    expect(log).toHaveBeenCalledWith("  spec/ directory kept");
    log.mockRestore();
  });

  test("requires both TTY streams and closes readline after an interactive run", async () => {
    const stdinDescriptor = Object.getOwnPropertyDescriptor(process.stdin, "isTTY");
    const stdoutDescriptor = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");
    const restoreStreamProperties = () => {
      if (stdinDescriptor) {
        Object.defineProperty(process.stdin, "isTTY", stdinDescriptor);
      } else {
        Reflect.deleteProperty(process.stdin, "isTTY");
      }
      if (stdoutDescriptor) {
        Object.defineProperty(process.stdout, "isTTY", stdoutDescriptor);
      } else {
        Reflect.deleteProperty(process.stdout, "isTTY");
      }
    };

    try {
      Object.defineProperty(process.stdin, "isTTY", { configurable: true, value: false });
      Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: true });
      await expect(initAiProject()).rejects.toThrow("requires an interactive terminal");

      Object.defineProperty(process.stdin, "isTTY", { configurable: true, value: true });
      Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: false });
      await expect(initAiProject()).rejects.toThrow("requires an interactive terminal");

      Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: true });
      const responses = ["", "", "", "", "", "", "", "", ""];
      const question = jest.fn(async () => responses.shift() ?? "");
      const close = jest.fn();
      jest.doMock("readline/promises", () => ({
        createInterface: () => ({ question, close }),
      }));
      let interactiveInit: typeof initAiProject | undefined;
      jest.isolateModules(() => {
        ({ initAiProject: interactiveInit } = require("../cli/commands/initAi.js") as {
          initAiProject: typeof initAiProject;
        });
      });
      jest.dontMock("readline/promises");

      await interactiveInit!(projectDir);

      expect(question).toHaveBeenCalledTimes(9);
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      jest.dontMock("readline/promises");
      restoreStreamProperties();
    }
  });
});
