import fs from "fs";
import path from "path";
import { Command } from "commander";
import { CLI_COMMAND_CATALOG } from "../cli/utils/CliCommandCatalog.js";

describe("ORM hardening phase 1 - CLI help catalog extraction", () => {
  test("plan records the extracted help catalog seam", () => {
    const planPath = path.resolve(
      process.cwd(),
      "validation tasks/ORM-Hardening-Phase1-CLI-Help-Catalog-Extraction-Plan.md",
    );
    const content = fs.readFileSync(planPath, "utf8");

    expect(content).toContain("Status: COMPLETED");
    expect(content).toContain("src/cli/utils/CliCommandCatalog.ts");
    expect(content).toContain("src/cli/eloquent.ts");
    expect(content).toContain("src/lab_test/orm.hardening.phase1.cli-help-catalog.logic.test.ts");
  });

  test("shared catalog covers the public CLI help surface", () => {
    const commands = CLI_COMMAND_CATALOG.map((entry) => entry.Command);

    expect(commands).toContain("init --ai");
    expect(commands).toContain("make:model <name>");
    expect(commands).toContain("make:registry");
    expect(commands).toContain("make:scenario <name>");
    expect(commands).toContain("db:seed");
    expect(commands).toContain("migrate:run [model]");
    expect(commands).toContain("factory:status");
    expect(commands).toContain("list");
    expect(new Set(commands).size).toBe(commands.length);
  });

  test("init command description exposes the AI initializer in root help", () => {
    jest.doMock("chalk", () => ({ __esModule: true, default: {} }));
    jest.doMock("../cli/commands/cacheClear.js", () => ({ cacheClear: jest.fn() }));
    jest.doMock("../cli/commands/cacheStats.js", () => ({ cacheStats: jest.fn() }));
    jest.doMock("../cli/commands/factoryStatus.js", () => ({ factoryStatus: jest.fn() }));
    jest.doMock("../cli/commands/initAi.js", () => ({ initAiProject: jest.fn() }));
    jest.doMock("../cli/utils/CliActionRuntime.js", () => ({ runCliAction: jest.fn() }));

    let registerCliSupportCommands!: (program: Command) => void;
    jest.isolateModules(() => {
      ({ registerCliSupportCommands } = require("../cli/utils/CliSupportCommandRegistration.js") as {
        registerCliSupportCommands: (program: Command) => void;
      });
    });

    const program = new Command().name("eloquent");
    registerCliSupportCommands(program);

    expect(program.helpInformation().replace(/\s+/g, " ")).toContain(
      "eloquent init --ai",
    );
  });

  test("eloquent list command renders from the shared catalog", () => {
    const helperPath = path.resolve(
      process.cwd(),
      "src/cli/utils/CliSupportCommandRegistration.ts",
    );
    const content = fs.readFileSync(helperPath, "utf8");

    expect(content).toContain('import { CLI_COMMAND_CATALOG } from "./CliCommandCatalog.js";');
    expect(content).toContain("console.table(CLI_COMMAND_CATALOG);");
    expect(content).not.toContain('Command: "make:model <name>"');
  });
});
