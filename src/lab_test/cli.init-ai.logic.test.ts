import fs from "fs";
import os from "os";
import path from "path";
import {
  parseAiInitDrivers,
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

  test("writes project instructions, plan, and a test directory without installing drivers", () => {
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
    ]);
    expect(result.testDirectoryCreated).toBe(true);
    expect(result.suggestedInstallCommand).toBe("npm install pg mongodb");
    expect(agentInstructions).toContain("Architecture pattern: DDD");
    expect(agentInstructions).toContain("plan/<task-slug>.md");
    expect(agentInstructions).toContain("<task-slug>.test.ts");
    expect(projectPlan).toContain("Schedule appointments for local clinics");
    expect(projectPlan).toContain("PostgreSQL (`pg`): package `pg`");
    expect(projectPlan).toContain("not run by this command");
    expect(fs.existsSync(path.join(projectDir, "test", ".gitkeep"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "package.json"))).toBe(false);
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
});
