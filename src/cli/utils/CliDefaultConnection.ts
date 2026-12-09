import fs from "fs";
import path from "path";
import { createInterface } from "readline/promises";
import type { CliBootstrapEnv } from "./CliBootstrapSupport.js";

const defaultConnections = ["mysql", "pg", "sqlite", "mongo"] as const;
type DefaultConnection = (typeof defaultConnections)[number];

export interface EnsureCliDefaultConnectionOptions {
  cwd?: string;
  ask?: (question: string) => Promise<string>;
}

function isDefaultConnection(value: string): value is DefaultConnection {
  return (defaultConnections as readonly string[]).includes(value);
}

function persistDefaultConnection(cwd: string, connection: DefaultConnection): void {
  const envPath = path.join(cwd, ".env");
  let content = "";

  if (fs.existsSync(envPath)) {
    const fileStat = fs.lstatSync(envPath);
    if (fileStat.isSymbolicLink() || !fileStat.isFile()) {
      throw new Error(`Refusing to update ${envPath}: expected a regular file.`);
    }
    content = fs.readFileSync(envPath, "utf8");
  }

  const newline = content.includes("\r\n") ? "\r\n" : "\n";
  const hadTrailingNewline = content.endsWith("\n");
  const lines = content ? content.split(/\r?\n/) : [];
  if (hadTrailingNewline) {
    lines.pop();
  }

  const connectionLine = `DB_CONNECTION=${connection}`;
  const matchingLines: number[] = [];
  for (const [index, line] of lines.entries()) {
    if (
      !line.trimStart().startsWith("#") &&
      /^\s*(?:export\s+)?DB_CONNECTION(?:\s*=|$)/.test(line)
    ) {
      matchingLines.push(index);
    }
  }

  if (matchingLines.length > 0) {
    for (const index of matchingLines) {
      lines[index] = connectionLine;
    }
  } else {
    lines.push(connectionLine);
  }

  const nextContent =
    lines.join(newline) +
    (hadTrailingNewline || content.length === 0 ? newline : "");
  fs.writeFileSync(envPath, nextContent, "utf8");
}

export async function ensureCliDefaultConnection(
  env: CliBootstrapEnv = process.env,
  options: EnsureCliDefaultConnectionOptions = {},
): Promise<string> {
  const configured = env.DB_CONNECTION?.trim();
  if (configured) {
    if (!isDefaultConnection(configured)) {
      throw new Error(
        `Unsupported DB_CONNECTION "${configured}". Choose mysql, pg, sqlite, or mongo.`,
      );
    }
    return configured;
  }

  if (
    !options.ask &&
    (!process.stdin.isTTY || !process.stdout.isTTY)
  ) {
    throw new Error(
      "DB_CONNECTION must be set before using this command. Run it in an interactive terminal to choose mysql, pg, sqlite, or mongo, or add DB_CONNECTION=pg to your .env. This sets only the driver; configure database name and credentials separately.",
    );
  }

  const readline = options.ask
    ? undefined
    : createInterface({ input: process.stdin, output: process.stdout });
  const ask =
    options.ask ??
    (async (question: string) => {
      return (await readline!.question(question)).trim();
    });

  let selected: DefaultConnection | undefined;
  try {
    console.log(
      "Choose the default DB_CONNECTION: mysql, pg, sqlite, or mongo. Example: pg. Only this selector is saved; set database name and credentials separately.",
    );
    while (!selected) {
      const answer = (await ask("DB_CONNECTION: ")).trim().toLowerCase();
      if (isDefaultConnection(answer)) {
        selected = answer;
      } else {
        console.log("Choose mysql, pg, sqlite, or mongo.");
      }
    }
  } finally {
    readline?.close();
  }

  persistDefaultConnection(options.cwd ?? process.cwd(), selected);
  env.DB_CONNECTION = selected;
  return selected;
}
