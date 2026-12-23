import { describe, expect, test, vi } from "vitest";

import {
  argument,
  command,
  getRunContext,
  option,
  program,
  type ProgramDeclaration,
} from "@auaust/extendo";
import { captureProgram } from "@auaust/extendo/testing";

import { createFailingProgram } from "#tests/helpers/createFailingProgram.ts";

function createGroupProgram(name: string, action: () => void) {
  return program({
    root: command({
      name: "program",
      subcommands: [command({ name, action: () => Promise.resolve(action) })],
    }),
  });
}

function createStepProgram(action: (step: string) => void) {
  return program({
    root: command({
      name: "program",
      arguments: [argument({ name: "step" })],
      action: () => Promise.resolve(action),
    }),
  });
}

function run(program: ProgramDeclaration, ...args: string[]) {
  return captureProgram(program, args);
}

describe("verbosity", () => {
  test.each([
    ["--debug", "failing"],
    ["failing", "--debug"],
  ])("prints the stack with the flag (%s %s)", async (...argv) => {
    const { output } = await run(createFailingProgram(), ...argv);

    expect(output).toContain("    at ");
  });

  test("prints nothing for a failing command under --silent", async () => {
    const {
      reports,
      exitCode,
    } = await run(createFailingProgram(), "failing", "--silent");

    expect(reports).toEqual([]);
    expect(exitCode).toBe(1);
  });

  test.each([
    [["nope", "--silent"]],
    [["nope", "extra", "--text", "--silent"]],
    [["nope", "--config", "--silent"]],
    [["program", "nope", "--silent"]],
    [["program", "failing", "--next", "program", "nope", "--silent"]],
  ])(
    "prints nothing for an unknown command under --silent (%j)",
    async (argv) => {
      const { root } = createFailingProgram();

      const declared = program({
        root: command({
          name: "program",
          options: [option({ name: "config", type: "string" })],
          subcommands: [root],
        }),
      });

      const { reports, exitCode } = await run(declared, ...argv);

      expect(reports).toEqual([]);
      expect(exitCode).toBe(1);
    },
  );

  test("prints a warning but not the result under --quiet", async () => {
    const declared = createGroupProgram("reporting", () => {
      getRunContext().reporter.warn("warning");
      getRunContext().reporter.log("result");
    });

    const { reports } = await run(declared, "reporting", "--quiet");

    expect(reports.map(({ text }) => text)).toEqual(["warning"]);
  });

  test("prints the completion line but not the result under --quiet", async () => {
    const declared = createGroupProgram("completing", () => {
      getRunContext().reporter.log("result");
      getRunContext().reporter.complete("done");
    });

    const { reports } = await run(declared, "completing", "--quiet");

    expect(reports).toMatchObject([
      {
        entry: { kind: "completion", text: "done" },
      },
    ]);
  });

  test.each([
    ["--quiet", "failing", "--verbose"],
    ["--silent", "failing", "--debug"],
  ])("rejects two verbosity flags (%s %s %s)", async (...argv) => {
    const { output, exitCode } = await run(createFailingProgram(), ...argv);

    expect(output).toContain("cannot be used with option");
    expect(output).not.toContain("outer");
    expect(exitCode).toBe(1);
  });

  test("prints details and progress only with --verbose", async () => {
    const declared = createGroupProgram("progress", () => {
      getRunContext().reporter.progress?.("progressing");
      getRunContext().reporter.info("detail");
    });

    const plain = await run(declared, "progress");

    const verbose = await run(declared, "progress", "--verbose");

    expect(plain.output).toBe("");
    expect(verbose.output).toBe("progressing\ndetail\n");
  });

  test("keeps --verbose of one chained invocation for the whole run", async () => {
    const declared = createStepProgram((step) => {
      getRunContext().reporter.info(`progressing ${step}`);
    });

    const { output } = await run(declared, "a", "--verbose", "--next", "b");

    expect(output).toMatch(/progressing a\n.*progressing b/su);
  });

  test("rejects verbosity flags set by two chained invocations", async () => {
    const action = vi.fn<(step: string) => void>();

    const declared = createStepProgram(action);

    const {
      output,
    } = await run(declared, "a", "--quiet", "--next", "b", "--verbose");

    expect(output).toBe(
      "invocation 2: option '--verbose' cannot be used with option '--quiet'\n",
    );

    expect(action).not.toHaveBeenCalled();
  });
});
