import { execFile } from "node:child_process";

import { describe, expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

function runAction(
  resolveEntry: (specifier: string) => string,
  action: string,
): Promise<{
  code: unknown;
  signal: unknown;
  stdout: string;
  stderr: string;
}> {
  const project = createTemporaryProject({
    "cli.mjs": `import { command, defer, getRunContext, option, program, runProgram } from ${JSON.stringify(resolveEntry("@auaust/extendo"))};

const never = () => new Promise(() => {});
const say = (text) => getRunContext().reporter.log(text);

runProgram(program({ root: command({ name: "cli", ${action} }) }));
`,
  });

  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [project.resolve("cli.mjs"), "--output", "json"],
      { timeout: binaryTimeout / 2 },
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

export function describeCrashes(
  resolveEntry: (specifier: string) => string,
): void {
  describe(
    "a run ended from outside its action",
    { timeout: binaryTimeout },
    () => {
      test.each([
        [
          "an action never settling",
          `action: async () => { defer(() => say("cleaned")); await never(); }`,
          ["The cli command never settled", "cleaned"],
        ],
        [
          "an option source never settling",
          `options: never, action() {}`,
          ["Resolving the arguments of cli never settled"],
        ],
        [
          "a cleanup never settling, the others running",
          `action() { defer(() => say("cleaned")); defer(never); }`,
          ["A deferred cleanup never settled", "cleaned"],
        ],
        [
          "a timer throwing, stopping what heeds the signal",
          `action: async () => {
          const held = setInterval(() => {}, 1000);
          getRunContext().signal.addEventListener("abort", () => clearInterval(held));
          defer(() => say("cleaned"));
          setTimeout(() => { throw new Error("timer broke"); });
          await never();
        }`,
          ["timer broke", "cleaned"],
        ],
        [
          "several rejections nothing handles",
          `action: async () => {
          Promise.reject(new Error("first lost"));
          Promise.reject(new Error("second lost"));
          await never();
        }`,
          ["first lost", "second lost"],
        ],
      ])("fails on %s", async (_case, action, reported) => {
        const { code, stdout, stderr } = await runAction(resolveEntry, action);

        const printed = `${stdout}${stderr}`;

        for (const text of reported) {
          expect(printed).toContain(text);
        }

        expect(printed).not.toContain("Node.js v");
        expect(code).toBe(1);
      });

      test("reports a failure whose cleanup a signal interrupts", async () => {
        const { signal, stderr } = await runAction(
          resolveEntry,
          `action() {
          defer(async () => {
            process.kill(process.pid, "SIGTERM");
            await new Promise((resolve) => setTimeout(resolve, 50));
          });
          throw new Error("action broke");
        }`,
        );

        expect(stderr).toContain("action broke");
        expect(signal).toBe("SIGTERM");
      });
    },
  );
}
