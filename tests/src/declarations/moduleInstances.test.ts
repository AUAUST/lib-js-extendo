import { describe, expect, test, vi } from "vitest";

import {
  command,
  findRunContext,
  getRunContext,
  option,
  program,
} from "@auaust/extendo";
import { captureProgram } from "@auaust/extendo/testing";
import { toPromise } from "@auaust/toolkit/async";

vi.resetModules();

const second = await import("@auaust/extendo");

describe("declarations from another module instance", () => {
  test("a group declared through a second import runs its commands", async () => {
    expect(second.command).not.toBe(command);

    const action = vi.fn();

    const declared = program({
      root: command({
        name: "program",
        subcommands: [
          second.command({
            name: "group",
            subcommands: [
              second.command({
                name: "leaf",
                action: () => toPromise(action),
              }),
            ],
          }),
        ],
      }),
    });

    await captureProgram(declared, ["group", "leaf", "--debug"]);

    expect(action).toHaveBeenCalledOnce();
  });

  test("an action reads the run's context and its usage error prints alone", async () => {
    const contexts: unknown[] = [];
    const reporters: unknown[] = [];

    const declared = program({
      root: second.command({
        name: "program",
        action: () => {
          contexts.push(getRunContext());

          return toPromise(() => {
            contexts.push(second.getRunContext());
            reporters.push(second.getReporter(), getRunContext().reporter);

            throw new second.CommandUsageError("pass a name");
          });
        },
      }),
    });

    const { output, exitCode } = await captureProgram(declared, []);

    expect(contexts[0]).toMatchObject({
      signal: expect.any(AbortSignal),
      reporter: expect.any(Object),
    });

    expect(contexts[1]).toBe(contexts[0]);
    expect(reporters[0]).toBe(reporters[1]);
    expect(output).toMatch(/^pass a name\n$/u);
    expect(exitCode).toBe(1);
  });

  test("an option rejects its value with a usage error", async () => {
    const declared = program({
      root: second.command({
        name: "program",
        options: [
          option({
            name: "count",
            type: "string",
            parse() {
              throw new second.CommandUsageError("expected a number");
            },
          }),
        ],
        action: () => toPromise(() => {}),
      }),
    });

    const { output } = await captureProgram(declared, ["--count", "x"]);

    expect(output).toContain("expected a number");
    expect(output).not.toContain("--debug");
  });

  test("no copy provides a context outside any run", () => {
    expect(findRunContext()).toBeUndefined();

    for (const read of [second.getRunContext, second.getReporter]) {
      expect(read).toThrow("Commands run only within runProgram");
    }
  });
});
