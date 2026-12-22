import { describe, expect, test } from "vitest";

import {
  argument,
  command,
  program,
  type ProgramDeclaration,
} from "@auaust/extendo";
import { captureProgram, type CapturedRun } from "@auaust/extendo/testing";

function run(program: ProgramDeclaration, ...args: string[]) {
  return captureProgram(program, args);
}

describe("timings", () => {
  function createTimedProgram() {
    return program({
      root: command({
        name: "program",
        subcommands: [
          command({
            name: "timed",
            action: () => {
              return Promise.resolve(() => {
                const start = performance.now();

                performance.measure("work:step", { start });
                performance.measure("work", { start });
              });
            },
          }),
        ],
      }),
    });
  }

  function readTimings({ output }: CapturedRun): string[] {
    return output.split("\n").filter((line) => {
      return line === "Timings" || line.startsWith("  ");
    });
  }

  test("prints each phase and the action's own measures under --quiet with --timings", async () => {
    const timings = readTimings(
      await run(createTimedProgram(), "timed", "--quiet", "--timings"),
    );

    expect(timings.map((row) => row.trim().split(/\s{2,}/u)[0])).toEqual([
      "Timings",
      "startup",
      "layer loading",
      "routing",
      "validation",
      "action loading",
      "execution",
      "work",
      "step",
    ]);

    expect(timings.at(-1)).toMatch(/^ {4}step/u);
  });

  test("prints them at debug alone, and never under --silent", async () => {
    const plain = await run(createTimedProgram(), "timed");

    const debug = await run(createTimedProgram(), "timed", "--debug");

    const silent = await run(
      createTimedProgram(),
      "timed",
      "--silent",
      "--timings",
    );

    expect(readTimings(plain)).toEqual([]);

    expect(debug.reports).toContainEqual(
      expect.objectContaining({
        kind: "debug",
        text: expect.stringMatching(/^Timings$/mu),
      }),
    );

    expect(silent.reports).toEqual([]);
  });

  test("names each chained invocation's phases after it", async () => {
    const declared = program({
      root: command({
        name: "program",
        arguments: [argument({ name: "step" })],
        action: () => Promise.resolve(() => {}),
      }),
    });

    const { output } = await run(declared, "a", "--timings", "--next", "b");

    expect(output).toMatch(
      /^ {2}invocation 2 .*\n {4}layer loading .*\n {4}routing /mu,
    );

    expect(output).toMatch(/^ {4}action loading /mu);
  });
});
