import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const run = promisify(execFile);

function createExecutable(
  resolveEntry: (specifier: string) => string,
  options: string,
  action = "() => {}",
) {
  return `import { getCompileCacheDir } from "node:module";

import { command, defer, getRunContext, program } from ${JSON.stringify(resolveEntry("@auaust/extendo"))};
import { version } from ${JSON.stringify(resolveEntry("@auaust/extendo/version"))};
import { launch } from ${JSON.stringify(resolveEntry("@auaust/extendo/launch"))};

process.on("exit", () => {
  process.stderr.write(String(getCompileCacheDir()));
});

await launch(async () => {
  return { program: program({ root: command({ name: "cli", action: ${action} }) }), extensions: [version("1.2.3")] };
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

    test("aborts the action on SIGINT, ending by that signal without a failure", async () => {
      const project = createTemporaryProject({
        "cli.mjs": createExecutable(
          resolveEntry,
          "{}",
          `async () => {
  const { signal } = getRunContext();

  signal.addEventListener("abort", () => {
    process.stdout.write("aborted");
  });

  process.kill(process.pid, "SIGINT");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`,
        ),
      });

      const running = run(process.execPath, [project.resolve("cli.mjs")]);

      await expect(running).rejects.toMatchObject({
        signal: "SIGINT",
        stdout: "aborted",
        stderr: "",
      });
    });

    test.each(["SIGINT", "SIGTERM", "SIGHUP"])(
      "awaits what the action deferred on %s, ending by that signal",
      async (signal) => {
        const project = createTemporaryProject({
          "cli.mjs": createExecutable(
            resolveEntry,
            "{}",
            `async () => {
  const { reporter } = getRunContext();

  defer(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));

    reporter.log("cleaned");
  });

  process.kill(process.pid, "${signal}");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`,
          ),
        });

        await expect(
          run(process.execPath, [project.resolve("cli.mjs")]),
        ).rejects.toMatchObject({
          signal,
          stdout: "cleaned\n",
          stderr: "",
        });
      },
    );

    test("takes a launcher's copy of the signal for no second one, even read late", async () => {
      const project = createTemporaryProject({
        "cli.mjs": createExecutable(
          resolveEntry,
          "{}",
          `async () => {
  defer(async () => {
    process.kill(process.pid, "SIGINT");
    process.kill(process.pid, "SIGTERM");

    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);

    await new Promise((resolve) => setTimeout(resolve, 10));

    process.stdout.write("cleaned");
  });

  process.kill(process.pid, "SIGINT");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`,
        ),
      });

      await expect(
        run(process.execPath, [project.resolve("cli.mjs")]),
      ).rejects.toMatchObject({ signal: "SIGINT", stdout: "cleaned" });
    });

    test("ends at once on a second signal, whatever is still deferred", async () => {
      const project = createTemporaryProject({
        "cli.mjs": createExecutable(
          resolveEntry,
          "{}",
          `async () => {
  defer(async () => {
    process.stdout.write("cleaning");

    setInterval(() => {
      process.kill(process.pid, "SIGTERM");
    }, 50);

    await new Promise((resolve) => setTimeout(resolve, 60_000));
  });

  process.kill(process.pid, "SIGINT");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`,
        ),
      });

      await expect(
        run(process.execPath, [project.resolve("cli.mjs")]),
      ).rejects.toMatchObject({ signal: "SIGTERM", stdout: "cleaning" });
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
