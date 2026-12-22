import { afterEach, describe, expect, test, vi } from "vitest";

import {
  command,
  CommandUsageError,
  getRunContext,
  program,
  type RunSlot,
} from "@auaust/extendo";
import { captureAction, captureProgram } from "@auaust/extendo/testing";
import { isError } from "@auaust/toolkit";

import { createFailingProgram } from "#tests/helpers/createFailingProgram.ts";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("runProgram", () => {
  test("prints the message and its causes without a stack", async () => {
    const {
      output,
      exitCode,
    } = await captureProgram(createFailingProgram(), ["failing"]);

    expect(output).toContain("outer\nCaused by: inner");
    expect(output).not.toContain("    at ");
    expect(exitCode).toBe(1);
  });

  test("prints the stack with the debug variable named after its root", async () => {
    vi.stubEnv("PROGRAM_DEBUG", "1");

    const {
      output,
    } = await captureProgram(createFailingProgram(), ["failing"]);

    expect(output).toContain("    at ");
  });

  test("ignores another program's debug variable, naming its own in the hint", async () => {
    vi.stubEnv("OTHER_DEBUG", "1");

    const {
      output,
    } = await captureProgram(createFailingProgram(), ["failing"]);

    expect(output).not.toContain("    at ");
    expect(output).toContain("set PROGRAM_DEBUG=1");
  });

  test("names a debug variable any shell can set for a dashed name", async () => {
    const { root } = createFailingProgram();

    const dashed = program({
      root: { ...root, name: "my-tool" },
    });

    const hinted = await captureProgram(dashed, ["failing"]);

    expect(hinted.output).toContain("set MY_TOOL_DEBUG=1");

    vi.stubEnv("MY_TOOL_DEBUG", "1");

    const debugged = await captureProgram(dashed, ["failing"]);

    expect(debugged.output).toContain("    at ");
  });

  test("prints the stack of an action failing after enabling debug", async () => {
    const { output } = await captureAction(() => {
      getRunContext().run.enableDebug();

      throw new Error("broken");
    });

    expect(output).toContain("    at ");
  });

  test("prints the stack once resolveDebug enables debug", async () => {
    const {
      output,
    } = await captureProgram(createFailingProgram(), ["failing"], {
      resolveDebug({ run }) {
        run.enableDebug();

        return Promise.resolve();
      },
    });

    expect(output).toContain("    at ");
  });

  test("still reports the failure when resolveDebug throws", async () => {
    const {
      output,
      exitCode,
    } = await captureProgram(createFailingProgram(), ["failing"], {
      resolveDebug: () => Promise.reject(new Error("unresolved")),
    });

    expect(output).toContain("outer\nCaused by: inner");
    expect(output).not.toContain("unresolved");
    expect(exitCode).toBe(1);
  });

  test("leads its error with the explanation it is given", async () => {
    const {
      output,
    } = await captureProgram(createFailingProgram(), ["failing"], {
      explain: () => {
        return "the fix";
      },
    });

    expect(output).toContain("the fix\nCaused by: outer");
  });

  describe("with a command describing its failures", () => {
    function createDescribedProgram() {
      const { root } = createFailingProgram();

      return program({
        root: command({
          name: "described",
          describe: () => "shadowed",
          subcommands: [
            command({
              name: "group",
              describe(failure) {
                return isError(failure) && failure.message === "inner"
                  ? "translated inner"
                  : undefined;
              },
              subcommands: [root],
            }),
          ],
        }),
      });
    }

    test("describes the failure and its causes by the deepest describer, after the run's explanation", async () => {
      const { output } = await captureProgram(
        createDescribedProgram(),
        ["group", "program", "failing"],
        {
          explain: () => {
            return "the fix";
          },
        },
      );

      expect(output).toContain(
        "the fix\nCaused by: outer\nCaused by: translated inner",
      );

      expect(output).not.toContain("Caused by: inner");
    });

    test("still prints the original messages with --debug", async () => {
      const { output } = await captureProgram(createDescribedProgram(), [
        "--debug",
        "group",
        "program",
        "failing",
      ]);

      expect(output).toContain("outer\nCaused by: translated inner");
      expect(output).toContain("outer\nCaused by: inner");
    });

    test("prints a cause its describer leaves out only with --debug", async () => {
      const { root } = createFailingProgram();

      const skipping = program({
        root: command({
          name: "skipping",
          describe: () => null,
          subcommands: [root],
        }),
      });

      const normal = await captureProgram(skipping, ["program", "failing"]);

      expect(normal.output).toContain("outer");
      expect(normal.output).not.toContain("Caused by");

      const debugged = await captureProgram(skipping, [
        "--debug",
        "program",
        "failing",
      ]);

      expect(debugged.output).toContain("outer\nCaused by: inner");
    });
  });

  test("prints a usage error alone and loads no action", async () => {
    const action = vi.fn(() => Promise.resolve(() => {}));

    const declared = program({
      root: command({
        name: "program",
        subcommands: [command({ name: "loaded", action })],
      }),
    });

    const {
      output,
      exitCode,
    } = await captureProgram(declared, ["loaded", "--nope"]);

    expect(output).toBe("unknown option '--nope'\n");
    expect(action).not.toHaveBeenCalled();
    expect(exitCode).toBe(1);
  });

  test("hands a usage error to onError, exit code 1 set", async () => {
    const onError = vi.fn();

    const {
      exitCode,
    } = await captureProgram(createFailingProgram(), ["nope"], {
      onError,
    });

    expect(onError).toHaveBeenCalledWith(
      new CommandUsageError("unknown command 'nope'"),
      {
        args: ["nope"],
        path: [],
        reporter: expect.any(Object),
        report: expect.any(Function),
      },
    );

    expect(exitCode).toBe(1);
  });

  test("keeps the exit code onError sets", async () => {
    const {
      exitCode,
    } = await captureProgram(createFailingProgram(), ["failing"], {
      onError(_error, { report }) {
        process.exitCode = 0;

        return report();
      },
    });

    expect(exitCode).toBe(0);
  });

  test("ends an aborted run with exit code 130, reporting its error at debug only", async () => {
    const settings = {
      signal: AbortSignal.abort(),
      onError: vi.fn(),
    };

    const silent = await captureProgram(
      createFailingProgram(),
      ["failing"],
      settings,
    );

    const debugged = await captureProgram(
      createFailingProgram(),
      ["failing", "--debug"],
      settings,
    );

    expect(silent).toMatchObject({ output: "", exitCode: 130 });
    expect(debugged.output).toContain("outer\nCaused by: inner");
    expect(debugged.output).toContain("    at ");
    expect(debugged.exitCode).toBe(130);
    expect(settings.onError).not.toHaveBeenCalled();
  });

  test("keeps the failing exit code an aborted action sets", async () => {
    const declared = program({
      root: command({
        name: "program",
        action() {
          process.exitCode = 3;
        },
      }),
    });

    const { exitCode } = await captureProgram(declared, [], {
      signal: AbortSignal.abort(),
    });

    expect(exitCode).toBe(3);
  });

  test("hands onError the resolved command path and the default report", async () => {
    let path: unknown;

    const {
      output,
      exitCode,
    } = await captureProgram(createFailingProgram(), ["failing"], {
      onError(_error, failure) {
        ({ path } = failure);

        return failure.report();
      },
    });

    expect(path).toEqual(["failing"]);
    expect(output).toContain("outer");
    expect(exitCode).toBe(1);
  });

  test("holds a slot's value once per run, for every invocation of its chain", async () => {
    const slot: RunSlot<object> = {
      create: vi.fn(() => {
        return {};
      }),
    };

    const values: object[] = [];

    const declared = program({
      root: command({
        name: "program",
        subcommands: [
          command({
            name: "read",
            action() {
              values.push(getRunContext().run.read(slot));
            },
          }),
        ],
      }),
    });

    await captureProgram(declared, ["read", "--next", "read"]);

    await captureProgram(declared, ["read"]);

    const [first, second, third] = values;

    expect(values).toHaveLength(3);
    expect(second).toBe(first);
    expect(third).not.toBe(first);
    expect(slot.create).toHaveBeenCalledTimes(2);
  });

  test("creates a slot's value with the program every invocation reads", async () => {
    const slot: RunSlot<unknown> = { create: ({ program }) => program };
    const programs: unknown[] = [];

    const declared = program({
      root: command({
        name: "program",
        subcommands: [
          command({
            name: "read",
            action() {
              const { run } = getRunContext();

              programs.push(run.program, run.read(slot));
            },
          }),
        ],
      }),
    });

    await captureProgram(declared, ["read", "--next", "read", "--verbose"]);

    const [first] = programs;

    expect(first).toMatchObject({
      values: { verbose: true },
    });

    expect(programs).toHaveLength(4);
    expect(programs.every((each) => each === first)).toBe(true);
  });

  test("creates a slot's value once per run when it is undefined", async () => {
    const slot: RunSlot<undefined> = { create: vi.fn() };

    const declared = program({
      root: command({
        name: "program",
        action() {
          const { run } = getRunContext();

          run.read(slot);
          run.read(slot);
        },
      }),
    });

    const { exitCode } = await captureProgram(declared, []);

    expect(exitCode).toBe(0);
    expect(slot.create).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["stdout", process.stdout],
    ["stderr", process.stderr],
  ])("ends quietly once %s's reader closes", async (_name, stream) => {
    await captureProgram(createFailingProgram(), ["failing"]);

    process.exitCode = 1;

    const closed = Object.assign(new Error("write EPIPE"), { code: "EPIPE" });

    expect(() => {
      return stream.emit("error", closed);
    }).not.toThrow();

    expect(process.exitCode).toBe(1);
  });

  test("still raises other errors of its output streams", async () => {
    await captureProgram(createFailingProgram(), ["failing"]);

    const failure = Object.assign(new Error("write EIO"), { code: "EIO" });

    expect(() => {
      return process.stdout.emit("error", failure);
    }).toThrow(failure);
  });
});
