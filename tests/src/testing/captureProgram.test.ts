import { stdout } from "node:process";

import { describe, expect, it, onTestFinished, vi } from "vitest";

import {
  argument,
  command,
  getRunContext,
  option,
  program,
} from "@auaust/extendo";
import { captureAction, captureProgram } from "@auaust/extendo/testing";
import { version } from "@auaust/extendo/version";
import { map } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";

function createGreeting(meet: () => Promise<void> = () => Promise.resolve()) {
  return program({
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

        await meet();

        stdout.write(`${name} wrote\n`);

        if (fail === true) {
          process.exitCode = 3;
        }

        reporter.info(`${name} detail`);
        reporter.log(`${name} ended`);
      },
    }),
  });
}

describe("captureProgram", () => {
  it("hands each overlapping run its own reports, output and exit code", async () => {
    const write = vi.spyOn(process.stdout, "write");
    const original = process;
    const met = Promise.withResolvers<undefined>();

    let waiting = 0;

    function meet(): Promise<void> {
      waiting += 1;

      if (waiting === 3) {
        met.resolve(undefined);
      }

      return met.promise;
    }

    const greet = createGreeting(meet);

    const [failing, passing, throwing] = await awaitAll([
      captureProgram(greet, ["--fail"]),
      captureProgram(greet),
      captureAction(async () => {
        await meet();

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
    const greet = createGreeting();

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

describe("a captured chain", () => {
  it("states the duration of each invocation, then the run's", async () => {
    let now = 1000;

    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);

    onTestFinished(() => {
      clock.mockRestore();
    });

    const waits = program({
      root: command({
        name: "waits",
        subcommands: [
          command({
            name: "wait",
            arguments: [argument({ name: "time" })],
            action(time) {
              now += Number(time);

              getRunContext().reporter.complete("waited");
            },
          }),
        ],
      }),
    });

    const {
      reports,
    } = await captureProgram(waits, ["wait", "20", "--next", "wait", "30"]);

    expect(map(reports, ({ entry }) => entry)).toMatchObject([
      { kind: "completion", duration: 20 },
      { kind: "completion", duration: 30 },
      { kind: "completion", duration: 1050 },
    ]);
  });
});

describe("captureAction", () => {
  it("captures at the verbosity its options set, else the given one", async () => {
    function action() {
      getRunContext().reporter.info("detail");
    }

    const [plain, verbose, given] = await awaitAll([
      captureAction(action),
      captureAction(action, ["--verbose"]),
      captureAction(action, [], { verbosity: "verbose" }),
    ]);

    expect(plain.output).toBe("");
    expect(verbose.output).toBe("detail\n");
    expect(given.output).toBe("detail\n");
  });
});
