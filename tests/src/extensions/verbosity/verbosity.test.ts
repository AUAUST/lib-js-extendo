import { describe, expect, test, vi } from "vitest";

import {
  argument,
  command,
  getRunContext,
  option,
  program,
} from "@auaust/extendo";
import { map } from "@auaust/toolkit/array";
import { toPromise } from "@auaust/toolkit/async";

import { createFailingProgram } from "#tests/helpers/createFailingProgram.ts";
import { runLine } from "#tests/helpers/runLine.ts";

function createGroupProgram(name: string, action: () => void) {
  return program({
    root: command({
      name: "program",
      subcommands: [command({ name, action: () => toPromise(action) })],
    }),
  });
}

function createStepProgram(action: (step: string) => void) {
  return program({
    root: command({
      name: "program",
      arguments: [argument({ name: "step" })],
      action: () => toPromise(action),
    }),
  });
}

describe("verbosity", () => {
  test.each(["--debug failing", "failing --debug"])(
    "prints the stack with the flag (%s)",
    async (line) => {
      const { output } = await runLine(createFailingProgram(), line);

      expect(output).toContain("    at ");
    },
  );

  test("prints nothing for a failing command under --silent", async () => {
    const {
      reports,
      exitCode,
    } = await runLine(createFailingProgram(), "failing --silent");

    expect(reports).toEqual([]);
    expect(exitCode).toBe(1);
  });

  test.each([
    "nope --silent",
    "nope extra --text --silent",
    "nope --config --silent",
    "program nope --silent",
    "program failing --next program nope --silent",
  ])(
    "prints nothing for an unknown command under --silent (%s)",
    async (line) => {
      const { root } = createFailingProgram();

      const declared = program({
        root: command({
          name: "program",
          options: [option({ name: "config", type: "string" })],
          subcommands: [root],
        }),
      });

      const { reports, exitCode } = await runLine(declared, line);

      expect(reports).toEqual([]);
      expect(exitCode).toBe(1);
    },
  );

  test("prints a warning but not the result under --quiet", async () => {
    const declared = createGroupProgram("reporting", () => {
      getRunContext().reporter.warn("warning");
      getRunContext().reporter.log("result");
    });

    const { reports } = await runLine(declared, "reporting --quiet");

    expect(map(reports, ({ text }) => text)).toEqual(["warning"]);
  });

  test("prints the completion line but not the result under --quiet", async () => {
    const declared = createGroupProgram("completing", () => {
      getRunContext().reporter.log("result");
      getRunContext().reporter.complete("done");
    });

    const { reports } = await runLine(declared, "completing --quiet");

    expect(reports).toMatchObject([
      {
        entry: { kind: "completion", text: "done" },
      },
    ]);
  });

  test.each(["--quiet failing --verbose", "--silent failing --debug"])(
    "rejects two verbosity flags (%s)",
    async (line) => {
      const { output, exitCode } = await runLine(createFailingProgram(), line);

      expect(output).toContain("cannot be used with option");
      expect(output).not.toContain("outer");
      expect(exitCode).toBe(1);
    },
  );

  test("prints details and progress only with --verbose", async () => {
    const declared = createGroupProgram("progress", () => {
      getRunContext().reporter.progress?.("progressing");
      getRunContext().reporter.info("detail");
    });

    const plain = await runLine(declared, "progress");

    const verbose = await runLine(declared, "progress --verbose");

    expect(plain.output).toBe("");
    expect(verbose.output).toBe("progressing\ndetail\n");
  });

  test.each([
    "--verbose a --next b",
    "a --verbose --next b",
    "a --next b --verbose",
  ])("applies --verbose to the whole chain (%s)", async (line) => {
    const declared = createStepProgram((step) => {
      getRunContext().reporter.info(`progressing ${step}`);
    });

    const { output } = await runLine(declared, line);

    expect(output).toMatch(/progressing a\n.*progressing b/su);
  });

  test("rejects verbosity flags set by two chained invocations", async () => {
    const action = vi.fn<(step: string) => void>();

    const declared = createStepProgram(action);

    const { output } = await runLine(declared, "a --quiet --next b --verbose");

    expect(output).toBe(
      "invocation 2: option '--verbose' cannot be used with option '--quiet'\n",
    );

    expect(action).not.toHaveBeenCalled();
  });
});
