import { describe, expect, onTestFinished, test, vi } from "vitest";

import {
  command,
  defer,
  extension,
  getRunContext,
  program,
  runProgram,
} from "@auaust/extendo";
import { chain } from "@auaust/extendo/chain";
import { createReporter, type Reporter } from "@auaust/extendo/reports";
import { captureAction, captureProgram } from "@auaust/extendo/testing";
import { noop } from "@auaust/toolkit";

function deferReport(text: string, cleanup: () => unknown = noop) {
  return defer(async () => {
    await Promise.resolve();

    getRunContext().reporter.log(text);

    await cleanup();
  });
}

function createOutput(reporter: Reporter, finish: () => void) {
  return {
    scenarios: [],
    open() {
      return Promise.resolve({
        reporter,
        print: noop,
        fork: () => reporter,
        finish,
      });
    },
  };
}

function findReceiver(before: readonly NodeJS.SignalsListener[]) {
  return process
    .listeners("SIGTERM")
    .find((listener) => !before.includes(listener));
}

describe("defer", () => {
  test("runs what a succeeding action deferred, last first, awaiting each", async () => {
    const { output, exitCode } = await captureAction(() => {
      deferReport("first", () => deferReport("nested"));
      deferReport("second");
      getRunContext().reporter.log("action");
    });

    expect(output).toBe("action\nsecond\nfirst\nnested\n");
    expect(exitCode).toBe(0);
  });

  test("runs what a failing action deferred before reporting its failure", async () => {
    const { reports, exitCode } = await captureAction(() => {
      deferReport("cleaned");

      throw new Error("broken");
    });

    expect(reports.map(({ text }) => text)).toEqual([
      "cleaned",
      expect.stringContaining("broken"),
    ]);

    expect(exitCode).toBe(1);
  });

  test("runs what an aborted action deferred, reporting a failed one", async () => {
    const controller = new AbortController();

    const { output, exitCode } = await captureAction(
      () => {
        deferReport("cleaned");

        defer(() => {
          throw new Error("stuck lock");
        });

        controller.abort();
      },
      [],
      { signal: controller.signal },
    );

    expect(output).toMatch(/^stuck lock\n[^]*cleaned\n$/u);
    expect(exitCode).toBe(1);
  });

  test("reports each failing one, words it as its command does and runs the others", async () => {
    const declared = program({
      root: command({
        name: "program",
        subcommands: [
          command({
            name: "described",
            describe: () => "described failure",
            action() {
              deferReport("cleaned");

              defer(() => {
                throw new Error("raw failure");
              });
            },
          }),
          command({ name: "other", action: noop }),
        ],
      }),
    });

    const { output, exitCode } = await captureProgram(
      declared,
      ["described", "--next", "other"],
      { extensions: [chain] },
    );

    expect(output).toContain("described failure");
    expect(output).not.toContain("raw failure");
    expect(output).toMatch(/cleaned\n$/u);
    expect(exitCode).toBe(1);
  });

  test("runs the others and hands over the action's failure when the failure handler throws", async () => {
    const cleanup = vi.fn();
    const failure = new Error("handler");
    const handled: unknown[] = [];

    await expect(
      captureAction(
        () => {
          defer(cleanup);

          defer(() => {
            throw new Error("broken");
          });

          throw new Error("action");
        },
        [],
        {
          onError(error) {
            handled.push(error);

            throw failure;
          },
        },
      ),
    ).rejects.toBe(failure);

    expect(cleanup).toHaveBeenCalledOnce();
    expect(handled).toEqual([new Error("broken"), new Error("action")]);
  });

  test("runs one ended early once, there", async () => {
    const { output } = await captureAction(async () => {
      {
        await using lock = deferReport("released");

        expect(lock).toBeDefined();
      }

      const early = deferReport("disposed");

      await early[Symbol.asyncDispose]();

      await early[Symbol.asyncDispose]();

      getRunContext().reporter.log("action");
    });

    expect(output).toBe("released\ndisposed\naction\n");
  });

  test("runs what an extension reporting on the ended run defers", async () => {
    const wrapping = extension({
      name: "wrapping",
      wrap: {
        options: [],
        verbosity: "default",
        engine() {
          deferReport("wrapped");
        },
      },
    });

    const { output } = await captureProgram(
      program({
        root: command({
          name: "program",
          action() {
            deferReport("action");
          },
        }),
      }),
      [],
      { extensions: [wrapping] },
    );

    expect(output).toBe("action\nwrapped\n");
  });

  test("fails clearly where the running copy cannot defer", async () => {
    const { output, exitCode } = await captureAction(() => {
      Object.assign(getRunContext().run, { defer: undefined });

      defer(noop);
    });

    expect(output).toContain("too old to defer: align the versions");
    expect(exitCode).toBe(1);
  });

  test.each([
    {
      name: "completes",
      cleanup: noop,
      rejects: false,
    },
    {
      name: "fails in a handler that throws",
      cleanup() {
        throw new Error("broken");
      },
      rejects: true,
    },
  ])(
    "ends its output once, after what an interrupted run deferred $name",
    async ({ cleanup, rejects }) => {
      const kill = vi.spyOn(process, "kill");
      const events: string[] = [];

      onTestFinished(() => {
        process.exitCode = undefined;

        kill.mockRestore();
      });

      function record() {
        events.push("reported");
      }

      const reporter = {
        error: record,
        warn: record,
        info: record,
        log: record,
        debug: record,
        complete: record,
      };

      const interrupted = Promise.withResolvers<string>();

      kill.mockImplementation((_pid, signal) => {
        events.push(String(signal));
        interrupted.resolve(String(signal));

        return true;
      });

      const listeners = process.listeners("SIGTERM");

      const running = runProgram(
        program({
          root: command({
            name: "program",
            async action() {
              deferReport("cleaned", cleanup);

              findReceiver(listeners)?.("SIGTERM");

              await interrupted.promise;
            },
          }),
        }),
        {
          argv: ["node", "program"],
          extensions: [],
          onError(error) {
            throw error;
          },
          output: createOutput(reporter, () => {
            events.push("finished");
          }),
        },
      );

      const [outcome] = await Promise.allSettled([running]);

      expect(outcome.status).toBe(rejects ? "rejected" : "fulfilled");
      expect(events).toEqual(["reported", "finished", "SIGTERM"]);
      expect(process.listeners("SIGTERM")).toEqual(listeners);
    },
  );

  test("ends its output before a second signal ends the process, awaiting no cleanup", async () => {
    const events: string[] = [];
    const hanging = Promise.withResolvers<undefined>();
    const started = Promise.withResolvers<undefined>();
    const listeners = process.listeners("SIGTERM");

    const kill = vi
      .spyOn(process, "kill")
      .mockImplementation((_pid, signal) => {
        events.push(String(signal));

        return true;
      });

    vi.useFakeTimers();

    onTestFinished(() => {
      process.exitCode = undefined;

      vi.useRealTimers();
      kill.mockRestore();
    });

    const running = runProgram(
      program({
        root: command({
          name: "program",
          async action() {
            defer(() => hanging.promise);

            started.resolve(undefined);

            await hanging.promise;
          },
        }),
      }),
      {
        argv: ["node", "program"],
        extensions: [],
        output: createOutput(createReporter({ print: noop }), () => {
          events.push("finished");
        }),
      },
    );

    await started.promise;

    const receive = findReceiver(listeners);

    receive?.("SIGINT");
    vi.advanceTimersByTime(1000);

    expect(events).toEqual([]);

    receive?.("SIGTERM");

    expect(events).toEqual(["finished", "SIGTERM"]);

    hanging.resolve(undefined);

    await running;

    expect(events.filter((event) => event === "finished")).toHaveLength(1);
  });

  test("ends its output when the failure handler throws", async () => {
    const finish = vi.fn();
    const failure = new Error("handler");

    onTestFinished(() => {
      process.exitCode = undefined;
    });

    await expect(
      runProgram(
        program({
          root: command({
            name: "program",
            action() {
              throw new Error("broken");
            },
          }),
        }),
        {
          argv: ["node", "program"],
          extensions: [],
          onError() {
            throw failure;
          },
          output: createOutput(createReporter({ print: noop }), finish),
        },
      ),
    ).rejects.toBe(failure);

    expect(finish).toHaveBeenCalledOnce();
  });
});
