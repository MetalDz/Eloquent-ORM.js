import fs from "fs";
import os from "os";
import path from "path";
import { ensureCliDefaultConnection } from "../cli/utils/CliDefaultConnection.js";
import type { CliBootstrapEnv } from "../cli/utils/CliBootstrapSupport.js";

describe("CLI default DB connection setup", () => {
  let projectDir: string;

  beforeEach(() => {
    projectDir = fs.mkdtempSync(path.join(os.tmpdir(), "eloquent-default-db-"));
    jest.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    fs.rmSync(projectDir, { recursive: true, force: true });
  });

  test.each(["mysql", "pg", "sqlite", "mongo"])(
    "uses the configured %s connection without prompting",
    async (connection) => {
      const ask = jest.fn();
      const env: CliBootstrapEnv = { DB_CONNECTION: connection };

      await expect(
        ensureCliDefaultConnection(env, { cwd: projectDir, ask }),
      ).resolves.toBe(connection);

      expect(ask).not.toHaveBeenCalled();
      expect(fs.existsSync(path.join(projectDir, ".env"))).toBe(false);
    },
  );

  test("uses process.env and default options when arguments are omitted", async () => {
    const originalConnection = process.env.DB_CONNECTION;
    process.env.DB_CONNECTION = "pg";

    try {
      await expect(ensureCliDefaultConnection()).resolves.toBe("pg");
    } finally {
      if (originalConnection === undefined) {
        delete process.env.DB_CONNECTION;
      } else {
        process.env.DB_CONNECTION = originalConnection;
      }
    }
  });

  test("rejects unsupported configured connection names", async () => {
    await expect(
      ensureCliDefaultConnection(
        { DB_CONNECTION: "mysql_test" },
        { cwd: projectDir, ask: jest.fn() },
      ),
    ).rejects.toThrow('Unsupported DB_CONNECTION "mysql_test"');
  });

  test("requires an interactive setup or a configured selector", async () => {
    const stdinDescriptor = Object.getOwnPropertyDescriptor(process.stdin, "isTTY");
    const stdoutDescriptor = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");

    try {
      Object.defineProperty(process.stdin, "isTTY", { configurable: true, value: false });
      Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: false });
      await expect(
        ensureCliDefaultConnection({}, { cwd: projectDir }),
      ).rejects.toThrow("DB_CONNECTION must be set");

      Object.defineProperty(process.stdin, "isTTY", { configurable: true, value: true });
      Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: false });
      await expect(
        ensureCliDefaultConnection({}, { cwd: projectDir }),
      ).rejects.toThrow("DB_CONNECTION must be set");
    } finally {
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
    }
  });

  test("asks for the selector, retries invalid values, and updates only DB_CONNECTION", async () => {
    const envPath = path.join(projectDir, ".env");
    fs.writeFileSync(
      envPath,
      "# DB_CONNECTION=mysql\nDB_CONNECTION\nDB_HOST=localhost\n",
      "utf8",
    );
    const env: CliBootstrapEnv = {};
    const ask = jest
      .fn<Promise<string>, [string]>()
      .mockResolvedValueOnce("oracle")
      .mockResolvedValueOnce("mongo");

    await expect(
      ensureCliDefaultConnection(env, { cwd: projectDir, ask }),
    ).resolves.toBe("mongo");

    expect(env.DB_CONNECTION).toBe("mongo");
    expect(fs.readFileSync(envPath, "utf8")).toBe(
      "# DB_CONNECTION=mysql\nDB_CONNECTION=mongo\nDB_HOST=localhost\n",
    );
    expect(fs.readFileSync(envPath, "utf8")).not.toContain("DB_NAME=");
    expect(ask).toHaveBeenCalledTimes(2);
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("Only this selector is saved"),
    );
    expect(console.log).toHaveBeenCalledWith("Choose mysql, pg, sqlite, or mongo.");
  });

  test("creates .env with only the selector when no environment file exists", async () => {
    const env: CliBootstrapEnv = {};
    const ask = jest.fn<Promise<string>, [string]>().mockResolvedValueOnce("pg");

    await ensureCliDefaultConnection(env, { cwd: projectDir, ask });

    expect(fs.readFileSync(path.join(projectDir, ".env"), "utf8")).toBe(
      "DB_CONNECTION=pg\n",
    );
  });

  test("preserves CRLF files when replacing the connection setting", async () => {
    const envPath = path.join(projectDir, ".env");
    fs.writeFileSync(envPath, "DB_CONNECTION=pg\r\nDB_HOST=localhost\r\n", "utf8");
    const ask = jest.fn<Promise<string>, [string]>().mockResolvedValueOnce("mongo");

    await ensureCliDefaultConnection({}, { cwd: projectDir, ask });

    expect(fs.readFileSync(envPath, "utf8")).toBe(
      "DB_CONNECTION=mongo\r\nDB_HOST=localhost\r\n",
    );
  });

  test("appends the selector when .env has no active DB_CONNECTION", async () => {
    const envPath = path.join(projectDir, ".env");
    fs.writeFileSync(envPath, "# DB_CONNECTION=mysql\nDB_HOST=localhost", "utf8");
    const ask = jest.fn<Promise<string>, [string]>().mockResolvedValueOnce("sqlite");

    await ensureCliDefaultConnection({}, { cwd: projectDir, ask });

    expect(fs.readFileSync(envPath, "utf8")).toBe(
      "# DB_CONNECTION=mysql\nDB_HOST=localhost\nDB_CONNECTION=sqlite",
    );
  });

  test("does not overwrite a non-regular .env path", async () => {
    fs.mkdirSync(path.join(projectDir, ".env"));

    await expect(
      ensureCliDefaultConnection({}, {
        cwd: projectDir,
        ask: jest.fn<Promise<string>, [string]>().mockResolvedValue("mysql"),
      }),
    ).rejects.toThrow("expected a regular file");
  });

  test("refuses to write through a symbolic-link .env", async () => {
    const envPath = path.join(projectDir, ".env");
    fs.writeFileSync(envPath, "", "utf8");
    jest.spyOn(fs, "lstatSync").mockReturnValue({
      isSymbolicLink: () => true,
      isFile: () => true,
    } as fs.Stats);

    await expect(
      ensureCliDefaultConnection({}, {
        cwd: projectDir,
        ask: jest.fn<Promise<string>, [string]>().mockResolvedValue("mysql"),
      }),
    ).rejects.toThrow("expected a regular file");
  });

  test("uses the current directory when no working directory option is provided", async () => {
    const originalCwd = process.cwd();
    const ask = jest.fn<Promise<string>, [string]>().mockResolvedValueOnce("sqlite");

    try {
      process.chdir(projectDir);
      await ensureCliDefaultConnection({}, { ask });
    } finally {
      process.chdir(originalCwd);
    }

    expect(fs.readFileSync(path.join(projectDir, ".env"), "utf8")).toBe(
      "DB_CONNECTION=sqlite\n",
    );
  });

  test("uses and closes the interactive readline prompt when TTY is available", async () => {
    const stdinDescriptor = Object.getOwnPropertyDescriptor(process.stdin, "isTTY");
    const stdoutDescriptor = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");
    const question = jest.fn<Promise<string>, [string]>().mockResolvedValue("mysql");
    const close = jest.fn();
    let ensureConnection = ensureCliDefaultConnection;

    try {
      Object.defineProperty(process.stdin, "isTTY", { configurable: true, value: true });
      Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: true });
      jest.doMock("readline/promises", () => ({
        createInterface: () => ({ question, close }),
      }));
      jest.isolateModules(() => {
        ensureConnection = (
          require("../cli/utils/CliDefaultConnection") as {
            ensureCliDefaultConnection: typeof ensureCliDefaultConnection;
          }
        ).ensureCliDefaultConnection;
      });

      await ensureConnection({}, { cwd: projectDir });

      expect(question).toHaveBeenCalledWith("DB_CONNECTION: ");
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      jest.dontMock("readline/promises");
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
    }
  });
});
