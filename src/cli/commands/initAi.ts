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

export interface AiInitProjectDefaults {
  projectName: string;
  framework: string;
  uiDesignSystem: string;
  drivers: AiInitDriver[];
  testFramework: string;
  detectedFromPackageJson: boolean;
}

export interface AiInitWriteResult {
  files: Array<{
    path: string;
    status: "created" | "updated" | "unchanged";
  }>;
  specDirectoryCreated: boolean;
  specPlaceholderCreated: boolean;
  suggestedInstallCommand: string | null;
}

interface PreparedAiProjectFile {
  path: string;
  absolutePath: string;
  content: string;
  status: "created" | "updated" | "unchanged";
}

interface PreparedAiProjectContext {
  files: PreparedAiProjectFile[];
  specDirectoryCreated: boolean;
  specPlaceholderCreated: boolean;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getNodeErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }
  return typeof error.code === "string" ? error.code : undefined;
}

function getDependencyNames(packageMetadata: Record<string, unknown>): Set<string> {
  const dependencies = new Set<string>();
  for (const section of ["dependencies", "devDependencies"]) {
    const values = packageMetadata[section];
    if (isRecord(values)) {
      for (const [name, version] of Object.entries(values)) {
        if (typeof version === "string") {
          dependencies.add(name);
        }
      }
    }
  }
  return dependencies;
}

function detectFramework(dependencies: Set<string>): string {
  const frameworkPackages: Array<[string, string]> = [
    ["next", "Next.js"],
    ["@nestjs/core", "NestJS"],
    ["express", "Express"],
    ["fastify", "Fastify"],
    ["hono", "Hono"],
    ["koa", "Koa"],
    ["react", "React"],
    ["vue", "Vue"],
    ["svelte", "Svelte"],
    ["@angular/core", "Angular"],
  ];
  const detected = frameworkPackages
    .filter(([packageName]) => dependencies.has(packageName))
    .map(([, label]) => label);

  if (dependencies.has("next")) {
    const nextFrameworks = detected.filter((name) => name !== "React");
    if (dependencies.has("typescript")) {
      nextFrameworks.push("TypeScript");
    }
    return nextFrameworks.join(", ");
  }

  if (dependencies.has("typescript")) {
    if (detected.length === 0) {
      return "Node.js and TypeScript";
    }
    detected.push("TypeScript");
  }
  if (detected.length > 0) {
    return detected.join(", ");
  }
  return "Node.js";
}

function detectUiDesignSystem(dependencies: Set<string>): string {
  const designSystems: Array<[string, string]> = [
    ["tailwindcss", "Tailwind CSS"],
    ["@mui/material", "Material UI"],
    ["@chakra-ui/react", "Chakra UI"],
    ["@mantine/core", "Mantine"],
    ["bootstrap", "Bootstrap"],
  ];
  const detected = designSystems
    .filter(([packageName]) => dependencies.has(packageName))
    .map(([, label]) => label);
  return detected.length > 0 ? detected.join(", ") : "None / not applicable";
}

function detectTestFramework(
  packageMetadata: Record<string, unknown>,
  dependencies: Set<string>,
): string {
  const scripts = packageMetadata.scripts;
  if (isRecord(scripts)) {
    for (const scriptName of ["test", "test:unit", "test:e2e"]) {
      const script = scripts[scriptName];
      if (typeof script === "string" && script.trim()) {
        const command =
          scriptName === "test" ? "npm test" : `npm run ${scriptName}`;
        return `${command} (${script.trim()})`;
      }
    }
  }

  const testRunners: Array<[string, string]> = [
    ["jest", "Jest"],
    ["vitest", "Vitest"],
    ["mocha", "Mocha"],
    ["ava", "AVA"],
    ["@playwright/test", "Playwright Test"],
  ];
  const detected = testRunners.find(([packageName]) =>
    dependencies.has(packageName),
  );
  return detected?.[1] ?? "Use the existing project test setup";
}

export function detectAiInitProjectDefaults(
  cwd = process.cwd(),
): AiInitProjectDefaults {
  const packagePath = path.join(cwd, "package.json");
  let packageContent: string;
  try {
    packageContent = fs.readFileSync(packagePath, "utf8");
  } catch (error) {
    if (getNodeErrorCode(error) === "ENOENT") {
      return {
        projectName: path.basename(cwd),
        framework: "Node.js and TypeScript",
        uiDesignSystem: "None / not applicable",
        drivers: [],
        testFramework: "Use the existing project test setup",
        detectedFromPackageJson: false,
      };
    }
    throw error;
  }

  let parsedPackage: unknown;
  try {
    parsedPackage = JSON.parse(packageContent);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to read project defaults: ${packagePath} is invalid JSON (${reason}).`);
  }
  if (!isRecord(parsedPackage)) {
    throw new Error(`Unable to read project defaults: ${packagePath} must contain a JSON object.`);
  }

  const dependencies = getDependencyNames(parsedPackage);
  const packageName =
    typeof parsedPackage.name === "string" && parsedPackage.name.trim()
      ? parsedPackage.name.trim()
      : path.basename(cwd);
  const drivers = (Object.keys(AI_INIT_DRIVER_PACKAGES) as AiInitDriver[]).filter(
    (driver) => dependencies.has(AI_INIT_DRIVER_PACKAGES[driver].packageName),
  );

  return {
    projectName: packageName,
    framework: detectFramework(dependencies),
    uiDesignSystem: detectUiDesignSystem(dependencies),
    drivers,
    testFramework: detectTestFramework(parsedPackage, dependencies),
    detectedFromPackageJson: true,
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
- Track each task in a dedicated \`plan/<task-slug>.md\` file and a matching test file under \`spec/\`.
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
2. Create or update a matching test file under \`spec/\`, using the project's language and test runner (for example, \`<task-slug>.test.ts\` or \`<task-slug>.test.js\`). The test must verify the task's behavior or, for docs/config-only changes, the relevant documentation/configuration contract. Do not create empty placeholder tests.
3. Update the plan with changed files and test results, and mark the task complete only after validation passes.

Keep the initial project brief in \`plan/PROJECT_PLAN.md\`; use a separate plan and test file under \`spec/\` for each subsequent task.

## Safety and validation

- Inspect existing scripts and run the narrowest relevant tests, type-check, and lint commands.
- Do not run destructive migrations, resets, or fresh operations against production.
- Do not overwrite existing project instructions outside the managed Eloquent ORM section.
`;
}

function prepareManagedSection(
  filePath: string,
  relativePath: string,
  body: string,
): PreparedAiProjectFile {
  const wrappedBody = `${managedStart}\n${body.trim()}\n${managedEnd}`;
  let nextContent = `${wrappedBody}\n`;
  let status: "created" | "updated" | "unchanged" = "created";
  let existing: string | undefined;

  try {
    const fileStat = fs.lstatSync(filePath);
    if (fileStat.isSymbolicLink() || !fileStat.isFile()) {
      throw new Error(`Refusing to overwrite ${filePath}: expected a regular file.`);
    }
    existing = fs.readFileSync(filePath, "utf8");
  } catch (error) {
    if (getNodeErrorCode(error) !== "ENOENT") {
      throw error;
    }
  }

  if (existing !== undefined) {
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
      const currentContent = existing.trimEnd();
      nextContent = currentContent
        ? `${currentContent}\n\n${wrappedBody}\n`
        : `${wrappedBody}\n`;
      status = "updated";
    }
  }

  return { path: relativePath, absolutePath: filePath, content: nextContent, status };
}

function normalizeAnswers(
  answers: AiProjectInitAnswers,
  cwd: string,
): AiProjectInitAnswers {
  return {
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
}

function prepareAiProjectContext(
  answers: AiProjectInitAnswers,
  cwd: string,
): PreparedAiProjectContext {
  const normalizedAnswers = normalizeAnswers(answers, cwd);
  const agentInstructionsPath = path.join(cwd, "AGENTS.md");
  const projectPlanPath = path.join(cwd, "plan", "PROJECT_PLAN.md");
  const files = [
    prepareManagedSection(
      agentInstructionsPath,
      "AGENTS.md",
      buildAgentInstructions(normalizedAnswers),
    ),
    prepareManagedSection(
      projectPlanPath,
      path.join("plan", "PROJECT_PLAN.md"),
      buildProjectPlan(normalizedAnswers),
    ),
  ];

  const specDirectoryPath = path.join(cwd, "spec");
  let specDirectoryExisted = true;
  let specDirectoryEntries: string[];
  try {
    const directoryStat = fs.lstatSync(specDirectoryPath);
    if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory()) {
      throw new Error(`Refusing to use ${specDirectoryPath}: expected a directory.`);
    }
    specDirectoryEntries = fs.readdirSync(specDirectoryPath);
  } catch (error) {
    if (getNodeErrorCode(error) !== "ENOENT") {
      throw error;
    }
    specDirectoryExisted = false;
    specDirectoryEntries = [];
  }

  const specPlaceholderCreated = specDirectoryEntries.length === 0;
  if (specPlaceholderCreated) {
    files.push({
      path: path.join("spec", ".gitkeep"),
      absolutePath: path.join(specDirectoryPath, ".gitkeep"),
      content: "",
      status: "created",
    });
  }

  const selectedPackages = normalizedAnswers.drivers.map(
    (driver) => AI_INIT_DRIVER_PACKAGES[driver].packageName,
  );

  return {
    files,
    specDirectoryCreated: !specDirectoryExisted,
    specPlaceholderCreated,
    suggestedInstallCommand:
      selectedPackages.length > 0
        ? `npm install ${selectedPackages.join(" ")}`
        : null,
  };
}

function toWriteResult(
  prepared: PreparedAiProjectContext,
): AiInitWriteResult {
  return {
    files: prepared.files.map(({ path: filePath, status }) => ({
      path: filePath,
      status,
    })),
    specDirectoryCreated: prepared.specDirectoryCreated,
    specPlaceholderCreated: prepared.specPlaceholderCreated,
    suggestedInstallCommand: prepared.suggestedInstallCommand,
  };
}

function writePreparedAiProjectContext(
  prepared: PreparedAiProjectContext,
): AiInitWriteResult {
  for (const file of prepared.files) {
    if (file.status === "unchanged") {
      continue;
    }
    fs.mkdirSync(path.dirname(file.absolutePath), { recursive: true });
    fs.writeFileSync(file.absolutePath, file.content, "utf8");
  }
  return toWriteResult(prepared);
}

export function writeAiProjectContext(
  answers: AiProjectInitAnswers,
  cwd = process.cwd(),
): AiInitWriteResult {
  return writePreparedAiProjectContext(prepareAiProjectContext(answers, cwd));
}

function formatProjectReview(
  answers: AiProjectInitAnswers,
  preview: AiInitWriteResult,
): string {
  const features =
    answers.coreFeatures.length > 0
      ? answers.coreFeatures.map((feature) => `  - ${feature}`).join("\n")
      : "  - Not specified yet";
  const driverLines =
    answers.drivers.length > 0
      ? answers.drivers
          .map((driver) => {
            const details = AI_INIT_DRIVER_PACKAGES[driver];
            return `  - ${details.label} (${details.packageName})`;
          })
          .join("\n")
      : "  - None selected";
  const fileLines = preview.files
    .map((file) => `  - ${file.status}: ${file.path}`)
    .join("\n");
  const specDirectoryStatus = preview.specDirectoryCreated
    ? "will be created"
    : "already exists";
  const installNote = preview.suggestedInstallCommand
    ? `Suggested later (not run): ${preview.suggestedInstallCommand}`
    : "No driver packages will be installed.";

  return `\nReview your project setup

  Project: ${answers.projectName}
  Purpose: ${answers.projectPurpose}
  Framework: ${answers.framework}
  Architecture: ${answers.architecture}
  UI system: ${answers.uiDesignSystem}
  Test setup: ${answers.testFramework}
  Main features:
${features}
  Drivers:
${driverLines}

Files to create or update:
${fileLines}
  spec/ directory: ${specDirectoryStatus}

${installNote}
No application source will be scaffolded.`;
}

async function collectAnswers(
  ask: AiInitPrompt,
  defaults: AiInitProjectDefaults,
  output: (message: string) => void,
): Promise<AiProjectInitAnswers> {
  const projectName = normalizeText(
    await ask("[1/8] Project name", defaults.projectName),
    defaults.projectName,
  );
  const projectPurpose = normalizeText(
    await ask("[2/8] What problem will this project solve?", "Not specified yet"),
    "Not specified yet",
  );
  const featuresInput = normalizeText(
    await ask("[3/8] Main features, comma-separated", "Not specified yet"),
    "Not specified yet",
  );
  const coreFeatures =
    featuresInput === "Not specified yet"
      ? []
      : parseList(featuresInput);
  const framework = normalizeText(
    await ask("[4/8] Framework and runtime stack", defaults.framework),
    defaults.framework,
  );
  const architecture = normalizeText(
    await ask(
      "[5/8] Architecture pattern (MVC, DDD, layered, hexagonal, or other)",
      "MVC",
    ),
    "MVC",
  );
  const uiDesignSystem = normalizeText(
    await ask(
      "[6/8] UI design system or component library (use none if not applicable)",
      defaults.uiDesignSystem,
    ),
    defaults.uiDesignSystem,
  );

  let drivers: AiInitDriver[] = [];
  while (true) {
    const driversInput = await ask(
      "[7/8] Database/cache drivers (mysql, pg, sqlite, mongo, memcached; comma-separated). Selection is recorded only; no packages are installed.",
      defaults.drivers.length > 0 ? defaults.drivers.join(", ") : "none",
    );
    try {
      drivers = parseAiInitDrivers(driversInput);
      break;
    } catch (error) {
      output(error instanceof Error ? error.message : String(error));
    }
  }

  const testFramework = normalizeText(
    await ask("[8/8] Test framework or test command", defaults.testFramework),
    defaults.testFramework,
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

export async function runAiInitWizard(
  ask: AiInitPrompt,
  cwd = process.cwd(),
  output: (message: string) => void = (message) => console.log(message),
): Promise<void> {
  const defaults = detectAiInitProjectDefaults(cwd);
  output("Eloquent ORM | AI project setup");
  output(
    defaults.detectedFromPackageJson
      ? "Detected project defaults from package.json. Review or change any answer."
      : "No package.json found. Using conservative defaults; review or change any answer.",
  );
  output("This wizard will not install packages or scaffold application source.\n");

  const answers = await collectAnswers(ask, defaults, output);
  const prepared = prepareAiProjectContext(answers, cwd);
  const preview = toWriteResult(prepared);
  output(formatProjectReview(answers, preview));

  let confirmed = false;
  while (true) {
    const response = (await ask("[Review] Apply these changes? (yes/no)", "yes"))
      .trim()
      .toLowerCase();
    if (response === "" || response === "y" || response === "yes") {
      confirmed = true;
      break;
    }
    if (response === "n" || response === "no") {
      break;
    }
    output("Please answer yes or no.");
  }

  if (!confirmed) {
    output("Setup cancelled. No files were changed.");
    return;
  }

  const result = writePreparedAiProjectContext(prepared);
  output("\nSetup complete:");
  for (const file of result.files) {
    output(`  ${file.status.padEnd(9)} ${file.path}`);
  }
  output(`  spec/ directory ${result.specDirectoryCreated ? "created" : "kept"}`);
  if (result.suggestedInstallCommand) {
    output(
      `Driver packages were recorded only. Not installed. Suggested later: ${result.suggestedInstallCommand}`,
    );
  } else {
    output("No driver packages were selected or installed.");
  }
}

export async function initAiProject(cwd = process.cwd()): Promise<void> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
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

  try {
    await runAiInitWizard(ask, cwd);
  } finally {
    readline.close();
  }
}
