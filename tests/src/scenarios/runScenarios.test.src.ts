import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";

import { defined } from "@auaust/toolkit/object";

import { command, getRunContext, option, program, runProgram } from "#core";
import { defaultExtensions } from "#extensions";
import { renderDenseEntry, type Printer } from "#reports";
import { scenarioOutput, type ScenarioPrinters } from "#scenarios";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();

  process.exitCode = undefined;
});

function createRecorder() {
  const printed: string[] = [];

  function recordAs(scenario: string): () => Printer {
    return () => {
      return {
        print() {
          printed.push(scenario);
        },
      };
    };
  }

  return { printed, recordAs };
}

function createScenarios(recordAs: (scenario: string) => () => Printer) {
  return {
    agent: recordAs("agent"),
    human: recordAs("human"),
    json: recordAs("json"),
  } satisfies ScenarioPrinters;
}

function createReportingProgram(printers?: ScenarioPrinters) {
  return program({
    root: command({
      name: "program",
      subcommands: [
        command({
          name: "report",
          action() {
            return Promise.resolve(() => {
              getRunContext().reporter.log("result");
            });
          },
          ...defined({ printers }),
        }),
      ],
    }),
  });
}

describe("runProgram scenarios", () => {
  test.each([
    [[], "agent"],
    [["--output", "human"], "human"],
  ])(
    "prints under CLAUDECODE with a TTY and %j as %s",
    async (flags, scenario) => {
      vi.stubEnv("CLAUDECODE", "1");

      const { isTTY } = process.stdout;

      process.stdout.isTTY = true;

      onTestFinished(() => {
        process.stdout.isTTY = isTTY;
      });

      const { printed, recordAs } = createRecorder();

      await runProgram(createReportingProgram(), {
        output: scenarioOutput({ scenarios: createScenarios(recordAs) }),
        extensions: defaultExtensions,
        argv: ["node", "program", "report", ...flags],
      });

      expect(printed).toStrictEqual([scenario]);
    },
  );

  test("prints through the program's printer for a scenario its command binds none for", async () => {
    const { printed, recordAs } = createRecorder();

    const unused = vi.fn(recordAs("bound human"));

    await runProgram(createReportingProgram({ human: unused }), {
      output: scenarioOutput({ scenarios: createScenarios(recordAs) }),
      extensions: defaultExtensions,
      argv: ["node", "program", "report", "--output", "json"],
    });

    expect(printed).toStrictEqual(["json"]);
    expect(unused).not.toHaveBeenCalled();
  });

  test("prints through the printer its command binds to the scenario", async () => {
    const { printed, recordAs } = createRecorder();

    await runProgram(createReportingProgram({ json: recordAs("bound json") }), {
      output: scenarioOutput({ scenarios: createScenarios(recordAs) }),
      extensions: defaultExtensions,
      argv: ["node", "program", "report", "--output", "json"],
    });

    expect(printed).toStrictEqual(["bound json"]);
  });

  test.each([
    [["report"], "json"],
    [["nope"], "json"],
    [["report", "--output", "human"], "human"],
  ])(
    "prints %j below a group declaring a scenario as %s",
    async (args, scenario) => {
      const { printed, recordAs } = createRecorder();

      const detect = vi.fn(() => "agent");

      const declared = program({
        root: command({
          name: "program",
          subcommands: [
            command({
              name: "group",
              scenario: "json",
              subcommands: [
                command({
                  name: "report",
                  action() {
                    return Promise.resolve(() => {
                      getRunContext().reporter.log("result");
                    });
                  },
                }),
              ],
            }),
          ],
        }),
      });

      await runProgram(declared, {
        output: scenarioOutput({
          scenarios: createScenarios(recordAs),
          detectors: [detect],
        }),
        extensions: defaultExtensions,
        argv: ["node", "program", "group", ...args],
      });

      expect(printed[0]).toBe(scenario);
      expect(detect).not.toHaveBeenCalled();
    },
  );

  test("fails an undeclared scenario as a usage error", async () => {
    const { printed, recordAs } = createRecorder();

    await runProgram(createReportingProgram(), {
      output: scenarioOutput({
        scenarios: createScenarios(recordAs),
        detectors: [() => "agent"],
      }),
      extensions: defaultExtensions,
      argv: ["node", "program", "report", "--output", "x"],
    });

    expect(printed).toStrictEqual(["agent"]);
    expect(process.exitCode).toBe(1);
  });

  test("prints the reports made before the scenario resolves first, in order, in that scenario", async () => {
    const printed: string[] = [];

    function recordAs(scenario: string): () => Printer {
      return () => {
        return {
          print(entry) {
            printed.push(`${scenario} ${renderDenseEntry(entry).join("")}`);
          },
        };
      };
    }

    const early = command({
      name: "early",
      scenario: "json",
      options: [
        () => {
          const { reporter } = getRunContext();

          reporter.log("first");
          reporter.warn("second");

          return Promise.resolve([option({ name: "loaded", type: "boolean" })]);
        },
      ],
      action() {
        return Promise.resolve(() => {
          getRunContext().reporter.log("third");
        });
      },
    });

    await runProgram(
      program({ root: command({ name: "program", subcommands: [early] }) }),
      {
        output: scenarioOutput({ scenarios: createScenarios(recordAs) }),
        extensions: defaultExtensions,
        argv: ["node", "program", "early"],
      },
    );

    expect(printed).toStrictEqual(["json first", "json second", "json third"]);
  });

  test("prints a chained command alone through the printer it binds, each completion stating its own duration", async () => {
    vi.spyOn(performance, "now").mockImplementation(() => now);

    let now = 1000;

    const printed: [string, number | undefined][] = [];

    function recordAs(scenario: string): () => Printer {
      return () => {
        return {
          print(entry) {
            if (entry.kind === "completion") {
              printed.push([scenario, entry.duration]);
            }
          },
        };
      };
    }

    function createTimed(
      name: string,
      duration: number,
      printers?: ScenarioPrinters,
    ) {
      return command({
        name,
        action() {
          return Promise.resolve(() => {
            now += duration;
            getRunContext().reporter.complete(name);
          });
        },
        ...defined({ printers }),
      });
    }

    await runProgram(
      program({
        root: command({
          name: "program",
          subcommands: [
            createTimed("first", 10),
            createTimed("second", 20, { json: recordAs("bound json") }),
            createTimed("third", 30),
          ],
        }),
      }),
      {
        output: scenarioOutput({ scenarios: createScenarios(recordAs) }),
        extensions: defaultExtensions,
        argv: [
          "node",
          "program",
          "--output",
          "json",
          "first",
          "--next",
          "second",
          "--next",
          "third",
        ],
      },
    );

    expect(printed).toStrictEqual([
      ["json", 10],
      ["bound json", 20],
      ["json", 30],
      ["json", 1060],
    ]);
  });
});
