import fs from "fs";
import os from "os";
import path from "path";
import {
  detectAiInitProjectDefaults,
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
});
