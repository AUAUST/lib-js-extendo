import { stdout } from "node:process";

import { describe, expect, it, vi } from "vitest";

import { command, getRunContext, option, program } from "#core";
import { version } from "#extensions";
import { captureAction, captureProgram } from "#testing";

const greet = program({
  root: command({
    name: "greet",
    options: [
      option({
        name: "fail",
        description: "Fail.",
        type: "boolean",
      }),
    ],
    async action({ fail }) {
      const { reporter } = getRunContext();
      const name = fail === true ? "failing" : "passing";

      reporter.log(`${name} started`);

      await new Promise((resolve) => {
        setTimeout(resolve, 5);
      });

      stdout.write(`${name} wrote\n`);

      if (fail === true) {
        process.exitCode = 3;
      }

      reporter.info(`${name} detail`);
      reporter.log(`${name} ended`);
    },
  }),
});

describe("captureProgram", () => {
  it("hands each overlapping run its own reports, output and exit code", async () => {
    const write = vi.spyOn(process.stdout, "write");
    const original = process;

    const [failing, passing, throwing] = await Promise.all([
      captureProgram(greet, ["--fail"]),
      captureProgram(greet),
      captureAction(() => {
        throw new Error("broken");
      }),
    ]);

    expect(failing).toMatchObject({
      output: "failing started\nfailing wrote\nfailing ended\n",
      exitCode: 3,
      failure: undefined,
    });

    expect(passing).toMatchObject({
      output: "passing started\npassing wrote\npassing ended\n",
      exitCode: 0,
      failure: undefined,
    });

    expect(throwing).toMatchObject({
      reports: [{ kind: "error", text: expect.stringContaining("broken") }],
      exitCode: 1,
      failure: new Error("broken"),
    });

    expect(write).not.toHaveBeenCalled();
    expect(process).toBe(original);
    expect(process.exitCode).toBeUndefined();
  });

  it("runs with the default extensions unless the test names its own", async () => {
    const withDefaults = await captureProgram(greet, ["--quiet"]);

    const extensions = [version("1.2.0")];

    const versioned = await captureProgram(greet, ["--version"], {
      extensions,
    });

    const refused = await captureProgram(greet, ["--quiet"], { extensions });

    expect(withDefaults.reports).toStrictEqual([]);
    expect(versioned.output).toContain("1.2.0");
    expect(refused.exitCode).toBe(1);
  });
});

describe("captureAction", () => {
  it("captures at the verbosity its options set, else the given one", async () => {
    function action() {
      getRunContext().reporter.info("detail");
    }

    const [plain, verbose, given] = await Promise.all([
      captureAction(action),
      captureAction(action, ["--verbose"]),
      captureAction(action, [], { verbosity: "info" }),
    ]);

    expect(plain.output).toBe("");
    expect(verbose.output).toBe("detail\n");
    expect(given.output).toBe("detail\n");
  });
});
