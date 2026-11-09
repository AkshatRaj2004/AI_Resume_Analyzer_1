import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

const isPlaceholder = (v: string) => /^your_.*_here$/i.test(v);

/**
 * Reads a config value. The project's `.env` file is re-read on every call so
 * that pasting a key into it takes effect without restarting the server (the
 * dev server snapshots `.env` into process.env at startup, which would go
 * stale). Falls back to real environment variables (Docker, hosting).
 */
export function getEnv(name: string): string | undefined {
  const fromFile = readDotEnv()[name]?.trim();
  if (fromFile && !isPlaceholder(fromFile)) return fromFile;

  const fromProcess = process.env[name]?.trim();
  if (fromProcess && !isPlaceholder(fromProcess)) return fromProcess;
  return undefined;
}

function readDotEnv(): Record<string, string | undefined> {
  const file = resolve(process.cwd(), ".env");
  if (!existsSync(file)) return {};
  try {
    return parseEnv(readFileSync(file, "utf8")) as Record<string, string | undefined>;
  } catch {
    return {};
  }
}
