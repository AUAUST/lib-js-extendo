import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const run = promisify(execFile);

function createExecutable(
  resolveEntry: (specifier: string) => string,
  options: string,
) {
  return `import { getCompileCacheDir } from "node:module";

import { command, program } from ${JSON.stringify(resolveEntry("@auaust/extendo"))};
import { version } from ${JSON.stringify(resolveEntry("@auaust/extendo/version"))};
import { launch } from ${JSON.stringify(resolveEntry("@auaust/extendo/launch"))};

process.on("exit", () => {
  process.stderr.write(String(getCompileCacheDir()));
});

await launch(async () => {
  return { program: program({ root: command({ name: "cli", action: () => Promise.resolve(() => {}) }) }), extensions: [version("1.2.3")] };
}, ${options});
`;
}

async function launchVersion(
  resolveEntry: (specifier: string) => string,
  options: string,
) {
  const project = createTemporaryProject({
    "cli.mjs": createExecutable(resolveEntry, options),
  });

  const {
    NODE_COMPILE_CACHE: _cache,
    NODE_DISABLE_COMPILE_CACHE: _disabled,
    ...env
  } = process.env;

  return run(process.execPath, [project.resolve("cli.mjs"), "--version"], {
    env: { ...env, NODE_OPTIONS: undefined },
  });
}

export function describeLaunch(
  resolveEntry: (specifier: string) => string,
): void {
  describe("launch", { timeout: binaryTimeout }, () => {
    test("runs the loaded program with the compile cache on", async () => {
      const { stdout, stderr } = await launchVersion(resolveEntry, "{}");

      expect(stdout.trim()).toBe("1.2.3");
      expect(stderr).not.toBe("undefined");
    });

    test("leaves the compile cache off when opted out", async () => {
      const {
        stdout,
        stderr,
      } = await launchVersion(resolveEntry, "{ compileCache: false }");

      expect(stdout.trim()).toBe("1.2.3");
      expect(stderr).toBe("undefined");
    });
  });
}
