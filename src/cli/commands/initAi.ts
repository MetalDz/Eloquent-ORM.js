import fs from "fs";
import path from "path";
import { createInterface } from "readline/promises";

export const AI_INIT_DRIVER_PACKAGES = {
  mysql: { label: "MySQL", packageName: "mysql2" },
  pg: { label: "PostgreSQL", packageName: "pg" },
  sqlite: { label: "SQLite", packageName: "better-sqlite3" },
  mongo: { label: "MongoDB", packageName: "mongodb" },
  memcached: { label: "Memcached cache", packageName: "memcached" },
} as const;

export type AiInitDriver = keyof typeof AI_INIT_DRIVER_PACKAGES;

export interface AiProjectInitAnswers {
  projectName: string;
  projectPurpose: string;
  coreFeatures: string[];
  framework: string;
  architecture: string;
  uiDesignSystem: string;
  drivers: AiInitDriver[];
  testFramework: string;
}

export type AiInitPrompt = (
  question: string,
  defaultValue: string,
) => Promise<string>;

export interface AiInitWriteResult {
  files: Array<{
    path: string;
    status: "created" | "updated" | "unchanged";
  }>;
  testDirectoryCreated: boolean;
  suggestedInstallCommand: string | null;
}

const managedStart = "<!-- eloquent-orm:init-ai:start -->";
const managedEnd = "<!-- eloquent-orm:init-ai:end -->";

function isAiInitDriver(value: string): value is AiInitDriver {
  return Object.prototype.hasOwnProperty.call(AI_INIT_DRIVER_PACKAGES, value);
}

export function parseAiInitDrivers(value: string): AiInitDriver[] {
  const normalized = value.trim().toLowerCase();
  if (normalized === "" || normalized === "none") {
    return [];
  }

  const selected = new Set<AiInitDriver>();
  for (const entry of normalized.split(",").map((driver) => driver.trim())) {
    if (!isAiInitDriver(entry)) {
      const available = Object.keys(AI_INIT_DRIVER_PACKAGES).join(", ");
      throw new Error(`Unknown driver "${entry}". Choose from: ${available}, or none.`);
    }
    selected.add(entry);
  }

  return [...selected];
}

function normalizeText(value: string, fallback: string): string {
  const normalized = value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return normalized || fallback;
}

function parseList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

async function collectAnswers(
  ask: AiInitPrompt,
  defaultProjectName: string,
): Promise<AiProjectInitAnswers> {
  const projectName = normalizeText(
    await ask("Project name", defaultProjectName),
    defaultProjectName,
  );
  const projectPurpose = normalizeText(
    await ask("What problem will this project solve?", "Not specified yet"),
    "Not specified yet",
  );
  const featuresInput = normalizeText(
    await ask("Main features, comma-separated", "Not specified yet"),
    "Not specified yet",
  );
  const coreFeatures =
    featuresInput === "Not specified yet"
      ? []
      : parseList(featuresInput);
  const framework = normalizeText(
    await ask("Framework and runtime stack", "Node.js and TypeScript"),
    "Node.js and TypeScript",
  );
  const architecture = normalizeText(
    await ask(
      "Architecture pattern (MVC, DDD, layered, hexagonal, or other)",
      "MVC",
    ),
    "MVC",
  );
  const uiDesignSystem = normalizeText(
    await ask(
      "UI design system or component library (use none if not applicable)",
      "None / not applicable",
    ),
    "None / not applicable",
  );

  let drivers: AiInitDriver[] = [];
  while (true) {
    const driversInput = await ask(
      "Database/cache drivers to use (mysql, pg, sqlite, mongo, memcached; comma-separated). Selection is recorded only; no packages are installed.",
      "none",
    );
    try {
      drivers = parseAiInitDrivers(driversInput);
      break;
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
    }
  }

  const testFramework = normalizeText(
    await ask(
      "Test framework or test command (or leave as default to detect it later)",
      "Use the existing project test setup",
    ),
    "Use the existing project test setup",
  );

  return {
    projectName,
    projectPurpose,
    coreFeatures,
    framework,
    architecture,
    uiDesignSystem,
    drivers,
    testFramework,
  };
}

function formatSelectedDrivers(drivers: AiInitDriver[]): string {
  if (drivers.length === 0) {
    return "- No database or cache drivers selected yet.";
  }

  return drivers
    .map((driver) => {
      const details = AI_INIT_DRIVER_PACKAGES[driver];
      return `- ${details.label} (\`${driver}\`): package \`${details.packageName}\``;
    })
    .join("\n");
}

function buildProjectPlan(answers: AiProjectInitAnswers): string {
  const features =
    answers.coreFeatures.length > 0
      ? answers.coreFeatures.map((feature) => `- ${feature}`).join("\n")
      : "- To be defined with the project owner.";
  const driverPackages = answers.drivers.map(
    (driver) => AI_INIT_DRIVER_PACKAGES[driver].packageName,
  );
  const installCommand =
    driverPackages.length > 0
      ? `Suggested later: \`npm install ${driverPackages.join(" ")}\` (not run by this command).`
      : "No driver installation was requested.";

  return `# Project Plan: ${answers.projectName}

## Project idea

${answers.projectPurpose}

## Initial scope

${features}

## Application choices

- Framework and runtime: ${answers.framework}
- Architecture pattern: ${answers.architecture}
- UI design system: ${answers.uiDesignSystem}
- Testing framework or command: ${answers.testFramework}

## Database and cache drivers

${formatSelectedDrivers(answers.drivers)}

${installCommand}

## AI implementation notes

- Treat this document as the initial project brief; confirm missing requirements before making significant architectural choices.
- Read the Eloquent ORM \`AI_GUIDE.md\` and the installed package's TypeScript declarations before using ORM APIs.
- Keep secrets out of plans, source files, command output, and generated examples.
- Track each task in a dedicated \`plan/<task-slug>.md\` file and a matching test file under \`test/\`.
`;
}

function buildAgentInstructions(answers: AiProjectInitAnswers): string {
  const selectedDrivers =
    answers.drivers.length > 0
      ? answers.drivers
          .map((driver) => `${driver} (${AI_INIT_DRIVER_PACKAGES[driver].packageName})`)
          .join(", ")
      : "not selected yet";

  return `# Agent instructions for ${answers.projectName}

## Project context

- Purpose: ${answers.projectPurpose}
- Framework and runtime: ${answers.framework}
- Architecture pattern: ${answers.architecture}
- UI design system: ${answers.uiDesignSystem}
- Selected database/cache drivers: ${selectedDrivers}
- Main project brief: \`plan/PROJECT_PLAN.md\`
- Expected test setup: ${answers.testFramework}

## Eloquent ORM guidance

- Read \`node_modules/@alpha.consultings/eloquent-orm.js/AI_GUIDE.md\` when the package is installed. Check the installed version and use only APIs supported by it.
- The driver selections above are recorded preferences only. This initialization command does not install packages; check \`package.json\` before using a driver and ask before adding dependencies.
- Follow the application's existing model and connection conventions. Never put secrets in generated files.
- For ORM-managed transaction flows, bind every participating model with \`.useTransaction(tx)\`; do not use raw SQL or unbound model calls.

## Required task tracking

For every task, including documentation and configuration tasks:

1. Before editing, create or update \`plan/<task-slug>.md\` with the goal, scope, acceptance criteria, and validation plan.
2. Create or update a matching test file under \`test/\`, using the project's language and test runner (for example, \`<task-slug>.test.ts\` or \`<task-slug>.test.js\`). The test must verify the task's behavior or, for docs/config-only changes, the relevant documentation/configuration contract. Do not create empty placeholder tests.
3. Update the plan with changed files and test results, and mark the task complete only after validation passes.

Keep the initial project brief in \`plan/PROJECT_PLAN.md\`; use a separate plan and test file for each subsequent task.

## Safety and validation

- Inspect existing scripts and run the narrowest relevant tests, type-check, and lint commands.
- Do not run destructive migrations, resets, or fresh operations against production.
- Do not overwrite existing project instructions outside the managed Eloquent ORM section.
`;
}

function upsertManagedSection(filePath: string, body: string): "created" | "updated" | "unchanged" {
  const wrappedBody = `${managedStart}\n${body.trim()}\n${managedEnd}`;
  let nextContent = `${wrappedBody}\n`;
  let status: "created" | "updated" | "unchanged" = "created";

  if (fs.existsSync(filePath)) {
    const existing = fs.readFileSync(filePath, "utf8");
    const hasStart = existing.includes(managedStart);
    const hasEnd = existing.includes(managedEnd);

    if (hasStart !== hasEnd) {
      throw new Error(`Incomplete Eloquent ORM managed section in ${filePath}.`);
    }

    if (hasStart && hasEnd) {
      const startIndex = existing.indexOf(managedStart);
      const endIndex = existing.indexOf(managedEnd);
      if (
        startIndex !== existing.lastIndexOf(managedStart) ||
        endIndex !== existing.lastIndexOf(managedEnd) ||
        endIndex < startIndex
      ) {
        throw new Error(`Ambiguous Eloquent ORM managed section in ${filePath}.`);
      }

      const endAfterMarker = endIndex + managedEnd.length;
      nextContent =
        existing.slice(0, startIndex) +
        wrappedBody +
        existing.slice(endAfterMarker);
      status = nextContent === existing ? "unchanged" : "updated";
    } else {
      nextContent = `${existing.trimEnd()}\n\n${wrappedBody}\n`;
      status = "updated";
    }
  }

  if (status !== "unchanged") {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, nextContent, "utf8");
  }

  return status;
}

export function writeAiProjectContext(
  answers: AiProjectInitAnswers,
  cwd = process.cwd(),
): AiInitWriteResult {
  const normalizedAnswers: AiProjectInitAnswers = {
    ...answers,
    projectName: normalizeText(answers.projectName, path.basename(cwd)),
    projectPurpose: normalizeText(answers.projectPurpose, "Not specified yet"),
    framework: normalizeText(answers.framework, "Not specified yet"),
    architecture: normalizeText(answers.architecture, "Not specified yet"),
    uiDesignSystem: normalizeText(
      answers.uiDesignSystem,
      "None / not applicable",
    ),
    testFramework: normalizeText(
      answers.testFramework,
      "Use the existing project test setup",
    ),
    coreFeatures: answers.coreFeatures.map((feature) =>
      normalizeText(feature, ""),
    ).filter(Boolean),
  };

  const agentInstructionsPath = path.join(cwd, "AGENTS.md");
  const projectPlanPath = path.join(cwd, "plan", "PROJECT_PLAN.md");
  const files = [
    {
      path: "AGENTS.md",
      status: upsertManagedSection(
        agentInstructionsPath,
        buildAgentInstructions(normalizedAnswers),
      ),
    },
    {
      path: path.join("plan", "PROJECT_PLAN.md"),
      status: upsertManagedSection(
        projectPlanPath,
        buildProjectPlan(normalizedAnswers),
      ),
    },
  ];

  const testDirectoryPath = path.join(cwd, "test");
  const testDirectoryExisted = fs.existsSync(testDirectoryPath);
  fs.mkdirSync(testDirectoryPath, { recursive: true });
  if (fs.readdirSync(testDirectoryPath).length === 0) {
    fs.writeFileSync(path.join(testDirectoryPath, ".gitkeep"), "", "utf8");
  }

  const selectedPackages = normalizedAnswers.drivers.map(
    (driver) => AI_INIT_DRIVER_PACKAGES[driver].packageName,
  );

  return {
    files,
    testDirectoryCreated: !testDirectoryExisted,
    suggestedInstallCommand:
      selectedPackages.length > 0
        ? `npm install ${selectedPackages.join(" ")}`
        : null,
  };
}

export async function initAiProject(cwd = process.cwd()): Promise<void> {
  if (!process.stdin.isTTY) {
    throw new Error(
      "`eloquent init --ai` requires an interactive terminal to gather project details.",
    );
  }

  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const ask: AiInitPrompt = async (question, defaultValue) => {
    const answer = await readline.question(`${question} [${defaultValue}]: `);
    return answer.trim() || defaultValue;
  };

  let answers: AiProjectInitAnswers;
  try {
    answers = await collectAnswers(ask, path.basename(cwd));
  } finally {
    readline.close();
  }

  const result = writeAiProjectContext(answers, cwd);
  console.log("\nAI project context is ready:");
  for (const file of result.files) {
    console.log(`- ${file.path} (${file.status})`);
  }
  console.log(`- test/ directory ${result.testDirectoryCreated ? "created" : "kept"}`);
  if (result.suggestedInstallCommand) {
    console.log(
      `Selected driver packages were recorded only. Suggested later: ${result.suggestedInstallCommand}`,
    );
  } else {
    console.log("No driver packages were installed.");
  }
}
