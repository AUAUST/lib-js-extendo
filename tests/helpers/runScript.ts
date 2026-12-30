import { execFile } from "node:child_process";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

export function runScript(
  content: string,
  args: readonly string[] = [],
  env: NodeJS.ProcessEnv = process.env,
  files: Record<string, string> = {},
): Promise<{
  code: unknown;
  signal: unknown;
  stdout: string;
  stderr: string;
}> {
  const project = createTemporaryProject({ ...files, "cli.mjs": content });

  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [project.resolve("cli.mjs"), ...args],
      { env, timeout: binaryTimeout / 2 },
      (error, stdout, stderr) => {
        resolve({
          code: error?.code ?? 0,
          signal: error?.signal,
          stdout,
          stderr,
        });
      },
    );
  });
}
