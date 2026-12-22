import { describe, expect, onTestFinished, test, vi } from "vitest";

import {
  command,
  findRunContext,
  getRunContext,
  option,
  program,
  runProgram,
} from "@auaust/extendo";

vi.resetModules();

const second = await import("@auaust/extendo");

function captureStderr(): () => string {
  const write = vi
    .spyOn(process.stderr, "write")
    .mockImplementation(() => true);

  const { exitCode } = process;

  onTestFinished(() => {
    process.exitCode = exitCode;
  });

  return () => {
    return write.mock.calls.map(([chunk]) => String(chunk)).join("");
  };
}

describe("declarations from another module instance", () => {
  test("a group declared through a second import runs its commands", async () => {
    expect(second.command).not.toBe(command);

    const action = vi.fn();

    captureStderr();

    const declared = program({
      root: command({
        name: "program",
        subcommands: [
          second.command({
            name: "group",
            subcommands: [
              second.command({
                name: "leaf",
                action: () => Promise.resolve(action),
              }),
            ],
          }),
        ],
      }),
    });

    await runProgram(declared, {
      argv: ["node", "program", "group", "leaf", "--debug"],
    });

    expect(action).toHaveBeenCalledOnce();
  });

  test("an action reads the run's context and its usage error prints alone", async () => {
    const readStderr = captureStderr();

    const contexts: unknown[] = [];

    const declared = program({
      root: second.command({
        name: "program",
        action: () => {
          contexts.push(getRunContext());

          return Promise.resolve(() => {
            contexts.push(second.getRunContext());

            throw new second.CommandUsageError("pass a name");
          });
        },
      }),
    });

    await runProgram(declared, { argv: ["node", "program"] });

    expect(contexts[0]).toMatchObject({
      signal: expect.any(AbortSignal),
      reporter: expect.any(Object),
    });

    expect(contexts[1]).toBe(contexts[0]);
    expect(readStderr()).toMatch(/^\S* ?pass a name\n$/u);
    expect(process.exitCode).toBe(1);
  });

  test("an option rejects its value with a usage error", async () => {
    const readStderr = captureStderr();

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
        action: () => Promise.resolve(() => {}),
      }),
    });

    await runProgram(declared, { argv: ["node", "program", "--count", "x"] });

    expect(readStderr()).toContain("expected a number");
    expect(readStderr()).not.toContain("--debug");
  });

  test("no copy provides a context outside any run", () => {
    expect(findRunContext()).toBeUndefined();

    expect(() => second.getRunContext()).toThrow(
      "Commands run only within runProgram",
    );
  });
});
