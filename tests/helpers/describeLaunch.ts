import { describe, expect, test } from "vitest";

import { trim } from "@auaust/toolkit/string";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { runScript } from "#tests/helpers/runScript.ts";

function createExecutable(
  resolveEntry: (specifier: string) => string,
  {
    options = "{}",
    action = "() => {}",
  }: { options?: string; action?: string },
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
  const {
    NODE_COMPILE_CACHE: _cache,
    NODE_DISABLE_COMPILE_CACHE: _disabled,
    ...env
  } = process.env;

  return runScript(createExecutable(resolveEntry, { options }), ["--version"], {
    ...env,
    NODE_OPTIONS: undefined,
  });
}

export function describeLaunch(
  resolveEntry: (specifier: string) => string,
): void {
  function runAction(action: string) {
    return runScript(createExecutable(resolveEntry, { action }));
  }

  describe("launch", { timeout: binaryTimeout }, () => {
    test("runs the loaded program with the compile cache on", async () => {
      const { stdout, stderr } = await launchVersion(resolveEntry, "{}");

      expect(trim(stdout)).toBe("1.2.3");
      expect(stderr).not.toBe("undefined");
    });

    test("aborts the action on SIGINT, ending by that signal without a failure", async () => {
      const ended = await runAction(`async () => {
  const { signal } = getRunContext();

  signal.addEventListener("abort", () => {
    process.stdout.write("aborted");
  });

  process.kill(process.pid, "SIGINT");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`);

      expect(ended).toMatchObject({
        signal: "SIGINT",
        stdout: "aborted",
        stderr: "",
      });
    });

    test.each(["SIGINT", "SIGTERM", "SIGHUP"])(
      "awaits what the action deferred on %s, ending by that signal",
      async (signal) => {
        const ended = await runAction(`async () => {
  const { reporter } = getRunContext();

  defer(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));

    reporter.log("cleaned");
  });

  process.kill(process.pid, "${signal}");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`);

        expect(ended).toMatchObject({
          signal,
          stdout: "cleaned\n",
          stderr: "",
        });
      },
    );

    test("takes a launcher's copy of the signal for no second one, even read late", async () => {
      const ended = await runAction(`async () => {
  defer(async () => {
    process.kill(process.pid, "SIGINT");
    process.kill(process.pid, "SIGTERM");

    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);

    await new Promise((resolve) => setTimeout(resolve, 10));

    process.stdout.write("cleaned");
  });

  process.kill(process.pid, "SIGINT");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`);

      expect(ended).toMatchObject({ signal: "SIGINT", stdout: "cleaned" });
    });

    test("ends at once on a second signal, whatever is still deferred", async () => {
      const ended = await runAction(`async () => {
  defer(async () => {
    process.stdout.write("cleaning");

    setInterval(() => {
      process.kill(process.pid, "SIGTERM");
    }, 50);

    await new Promise((resolve) => setTimeout(resolve, 60_000));
  });

  process.kill(process.pid, "SIGINT");

  await new Promise((resolve) => setTimeout(resolve, 60_000));
}`);

      expect(ended).toMatchObject({ signal: "SIGTERM", stdout: "cleaning" });
    });

    test("leaves the compile cache off when opted out", async () => {
      const {
        stdout,
        stderr,
      } = await launchVersion(resolveEntry, "{ compileCache: false }");

      expect(trim(stdout)).toBe("1.2.3");
      expect(stderr).toBe("undefined");
    });
  });
}
