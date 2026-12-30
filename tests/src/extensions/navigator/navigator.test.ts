import { WriteStream } from "node:tty";
import { styleText } from "node:util";

import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";

import {
  argument,
  command,
  commandSource,
  CommandUsageError,
  forwardingCommand,
  getReporter,
  option,
  program,
  runProgram,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { scenarioOutput } from "@auaust/extendo/scenarios";
import { noop } from "@auaust/toolkit";
import { join, map } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";
import { includes, repeat, split } from "@auaust/toolkit/string";

import { keys } from "#tests/fixtures/keys.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { drawScreen } from "#tests/helpers/drawScreen.ts";
import { stubKeyboard } from "#tests/helpers/stubKeyboard.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

const { enter, escape, up, down, interrupt, end } = keys;

const plumbing = helpNotes({ plumbing: true });

function createProgram() {
  const greet = vi.fn();
  const migrate = vi.fn();
  const forward = vi.fn();

  const demo = program({
    root: command({
      name: "demo",
      subcommands: [
        command({
          name: "greet",
          description: `Greets somebody ${repeat("at length ", 20)}`,
          arguments: [
            argument({
              name: "who",
              parse(who) {
                if (who === "nobody") {
                  throw new CommandUsageError("Name somebody.");
                }

                return who;
              },
            }),
          ],
          options: [
            option({
              name: "tone",
              type: "string",
              required: true,
              choices: ["warm", "cold"],
            }),
            option({
              name: "loud",
              type: "boolean",
              conflicts: ["low"],
            }),
            option({ name: "low", type: "boolean" }),
          ],
          action: greet,
        }),
        command({
          name: "db",
          subcommands: [
            command({
              name: "migrate",
              description: "Bring the schema up to date.",
              scenario: "json",
              action: migrate,
            }),
          ],
        }),
        forwardingCommand({ name: "sh", action: forward }),
        command({
          name: "inner",
          annotations: [plumbing],
          subcommands: [command({ name: "dump", action: vi.fn() })],
        }),
      ],
    }),
  });

  return {
    demo,
    greet,
    migrate,
    forward,
  };
}

const actions = createProgram();

function run(
  args: readonly string[],
  settings: { detected?: string; signal?: AbortSignal } = {},
): Promise<void> {
  const { detected = "human", ...rest } = settings;

  return runProgram(actions.demo, {
    ...rest,
    argv: ["node", "demo", ...args],
    output: scenarioOutput({ detectors: [() => detected] }),
  });
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

function forgetPackageManager() {
  for (const name of ["npm_lifecycle_event", "npm_config_user_agent"]) {
    vi.stubEnv(name, undefined);
  }
}

function forbidStyles() {
  vi.stubEnv("NO_COLOR", "1");
  vi.stubEnv("FORCE_COLOR", undefined);

  Object.assign(process.stderr, {
    getColorDepth: WriteStream.prototype.getColorDepth,
  });

  onTestFinished(() => {
    Reflect.deleteProperty(process.stderr, "getColorDepth");
  });
}

function runForms(args: readonly string[]): Promise<void> {
  const forms = program({
    root: command({
      name: "demo",
      subcommands: [
        command({
          name: "pack",
          options: [
            option({
              name: "only",
              type: "string",
              multiple: true,
              choices: ["a", "b"],
            }),
            option({
              name: "tone",
              type: "string",
              choices: ["warm", "cold"],
            }),
            option({
              name: "tag",
              type: "string",
              multiple: true,
            }),
          ],
          action: noop,
        }),
        command({
          name: "tools",
          subcommands: [
            command({ name: "build", action: noop }),
            command({
              name: "dump",
              annotations: [plumbing],
              action: noop,
            }),
          ],
        }),
      ],
    }),
  });

  return runProgram(forms, {
    argv: ["node", "demo", ...args],
    output: scenarioOutput({ detectors: [() => "human"] }),
  });
}

describe("navigator", () => {
  test("asks for what a command requires, then runs it as if typed, keeping the run options", async () => {
    forgetPackageManager();

    const { answer, readScreen } = stubKeyboard();

    await awaitAll([
      run(["--verbose"]),
      answer(
        ["choose a command", enter],
        ["<who>", "nobody", enter],
        ["Name somebody.", repeat("\u007F", 6), "Bob Smith", enter],
        ["--tone", down, enter],
        ["optional value", down, enter],
        ["--loud (given)", enter],
        ["Run this command?", enter],
      ),
    ]);

    const screen = readScreen();

    expect(actions.greet).toHaveBeenCalledExactlyOnceWith("Bob Smith", {
      tone: "cold",
      loud: true,
    });

    expect(screen).toContain(
      "demo --verbose greet 'Bob Smith' --tone cold --loud",
    );

    expect(screen).toMatch(/greet {2}.*at length.*…\n/u);
    expect(screen).toContain("demo greet <who> [options]");
  });

  test("shows the line each highlighted row and typed text would make", async () => {
    forgetPackageManager();
    forbidStyles();

    const { answer } = stubKeyboard();

    await awaitAll([
      run(["--verbose", "db"]),
      answer(
        ["demo --verbose db migrate\n", down],
        ["demo --verbose\n", enter],
        ["demo --verbose greet\n", "schema"],
        ["demo --verbose db migrate\n", repeat("\u007F", 6), "greet"],
        ["demo --verbose greet\n", enter],
        ["<who>", "Al B"],
        ["demo --verbose greet 'Al B'\n", enter],
        ["demo --verbose greet 'Al B' --tone warm\n", down],
        ["demo --verbose greet 'Al B' --tone cold\n", enter],
        ["optional value", down],
        ["--tone cold --loud\n", enter],
        ["--loud (given)", down],
        ["--tone cold\n", end],
      ),
    ]);
  });

  test("counts ticked choices as built, and adds the flag of an option to fill in", async () => {
    forgetPackageManager();

    const { answer } = stubKeyboard();

    await awaitAll([
      runForms([]),
      answer(
        ["choose a command", enter],
        ["optional value", "only"],
        ["demo pack --only\n", enter],
        ["demo pack --only a\n", "\t", down],
        ["demo pack --only a --only b\n", end],
      ),
    ]);
  });

  test("shows the line without a value given once (none) is highlighted", async () => {
    forgetPackageManager();
    forbidStyles();

    const { answer } = stubKeyboard();

    await awaitAll([
      runForms([]),
      answer(
        ["choose a command", enter],
        ["optional value", "tone", enter],
        ["demo pack --tone warm\n", enter],
        ["optional value", "tone", enter],
        ["(none)", down],
        ["demo pack --tone cold\n", down],
        ["demo pack\n", end],
      ),
    ]);
  });

  test("counts the values typed before as built, and the one being typed as added", async () => {
    forgetPackageManager();

    const { answer, readDrawing } = stubKeyboard();

    await awaitAll([
      runForms([]),
      answer(
        ["choose a command", enter],
        ["optional value", "tag", enter],
        ["Value 1", "one"],
        ["demo pack --tag one\n", enter],
        ["Value 2", "two"],
        ["demo pack --tag one --tag two\n", end],
      ),
    ]);

    const kept = (word: string) => styleText("dim", word);
    const added = (word: string) => styleText(["bold", "cyan"], word);

    expect(readDrawing()).toContain(
      join(
        [
          ...map(["demo", "pack", "--tag", "one"], kept),
          ...map(["--tag", "two"], added),
        ],
        " ",
      ),
    );
  });

  test("leaves the line as it is on the way back from the plumbing commands", async () => {
    forgetPackageManager();
    forbidStyles();

    const { answer } = stubKeyboard();

    await awaitAll([
      runForms(["tools"]),
      answer(
        ["demo tools build\n", down],
        ["demo tools\n", enter],
        ["demo tools dump\n", down],
        ["demo tools\n", end],
      ),
    ]);
  });

  test("redraws a line wider than the terminal whole, an open quote read as closed", async () => {
    forgetPackageManager();

    const { answer, readDrawing } = stubKeyboard();

    stubTerminal(30, process.stderr);

    await awaitAll([
      run(["db"]),
      (async () => {
        await answer(
          ["choose a command", escape],
          ["demo: choose", down, down, enter],
          ["Arguments of demo sh", `'${repeat("long ", 20)}`],
          ["long '", repeat("\u007F", 99)],
          ["demo sh l", "\u007F"],
        );

        await vi.waitFor(() => {
          expect(drawScreen(readDrawing(), 30).slice(-5)).toEqual([
            "│  quote those holding spaces",
            "│  demo sh ''",
            "│  '█",
            "└",
            "",
          ]);
        });

        await answer(["", end]);
      })(),
    ]);

    expect(join(drawScreen(readDrawing(), 30), "\n")).not.toContain("long");
  });

  test("refuses an option conflicting with one given", async () => {
    const { answer } = stubKeyboard();

    await awaitAll([
      run([]),
      answer(
        ["choose a command", enter],
        ["<who>", "Al", enter],
        ["--tone", enter],
        ["optional value", down, enter],
        ["--loud (given)", down, down, enter],
        ["cannot be used with", enter],
        ["Run this command?", enter],
      ),
    ]);

    expect(actions.greet).toHaveBeenCalledExactlyOnceWith("Al", {
      tone: "warm",
      loud: true,
    });
  });

  test("accepts a value the command refuses only until an optional one joins it", async () => {
    const copy = vi.fn();

    const joint = program({
      root: command({
        name: "demo",
        subcommands: [
          command({
            name: "copy",
            arguments: [argument({ name: "from" })],
            options: [option({ name: "to", type: "string" })],
            parse(from, options, _invocation) {
              if (options.to === undefined) {
                throw new CommandUsageError("Name a target.");
              }

              return [from, options.to];
            },
            action: copy,
          }),
        ],
      }),
    });

    const { answer } = stubKeyboard();

    await awaitAll([
      runProgram(joint, {
        argv: ["node", "demo"],
        output: scenarioOutput({ detectors: [() => "human"] }),
      }),
      answer(
        ["choose a command", enter],
        ["<from>", "a", enter],
        ["optional value", enter],
        ["Name a target.", down, enter],
        ["--to", "b", enter],
        ["--to <value> = b", enter],
        ["Run this command?", enter],
      ),
    ]);

    expect(copy).toHaveBeenCalledExactlyOnceWith("a", "b");
  });

  test("finds a deeper command by its description, and prints its line alone", async () => {
    forgetPackageManager();

    const { answer, readOutput, setRawMode } = stubKeyboard();

    await awaitAll([
      run([]),
      answer(
        ["choose a command", "schema"],
        ["db migrate", enter],
        ["Run this command?", down, enter],
      ),
    ]);

    expect(readOutput()).toBe("demo db migrate\n");
    expect(actions.migrate).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();
    expect(setRawMode).toHaveBeenLastCalledWith(false);
  });

  test("states the package script a run started from", async () => {
    vi.stubEnv("npm_lifecycle_event", "test");
    vi.stubEnv("npm_config_user_agent", "pnpm/12.0.0");

    const project = createTemporaryProject({
      "package.json": JSON.stringify({
        scripts: { test: "demo db" },
      }),
    });

    vi.stubEnv("npm_package_json", project.resolve("package.json"));

    const { answer, readOutput } = stubKeyboard();

    await awaitAll([
      run(["db"]),
      answer(["choose a command", enter], ["Run this command?", down, enter]),
    ]);

    expect(readOutput()).toBe("pnpm run test migrate\n");
  });

  test("prints for the scenario of the command chosen", async () => {
    const { answer, readOutput } = stubKeyboard();

    actions.migrate.mockImplementationOnce(() => {
      getReporter().log("migrated");
    });

    await awaitAll([
      run(["db"]),
      answer(["choose a command", enter], ["Run this command?", enter]),
    ]);

    expect(JSON.parse(readOutput())).toMatchObject({ text: "migrated" });
  });

  test("goes up to the root, then takes the raw arguments of a forwarding command", async () => {
    const { answer } = stubKeyboard();

    await awaitAll([
      run(["db"]),
      answer(
        ["demo db: choose a command", escape],
        ["demo: choose a command", down, down, enter],
        ["Arguments of demo sh", `--next 'a b`, enter],
        ["left open", "'", enter],
        ["Run this command?", enter],
      ),
    ]);

    expect(actions.forward).toHaveBeenCalledExactlyOnceWith(["--next", "a b"]);
  });

  test("lists plumbing commands apart, and directly where a group holds no others", async () => {
    const { answer, readScreen } = stubKeyboard();

    await awaitAll([
      run([]),
      answer(
        ["plumbing commands (1)", down, down, down, down, enter],
        ["choose a plumbing command", enter],
        ["demo inner: choose a command", end],
      ),
    ]);

    const [
      direct = "",
      apart = "",
    ] = split(readScreen(), "choose a plumbing command");

    expect(direct).not.toContain("inner");
    expect(apart).toContain("inner");
    expect(readScreen()).toContain("dump");
  });

  test.each([
    {
      name: "highlights the first row as late results arrive",
      moves: [],
      chosen: "Arguments of demo pricing families",
    },
    {
      name: "leaves the highlight on a row moved to as late results arrive",
      moves: [down, up],
      chosen: "Arguments of demo tools",
    },
  ])("$name", async ({ moves, chosen }) => {
    const opening = Promise.withResolvers<undefined>();

    const late = program({
      root: command({
        name: "demo",
        subcommands: [
          forwardingCommand({
            name: "tools",
            description: "Reads pricing families.",
            action: noop,
          }),
          command({
            name: "pricing",
            subcommands: [
              commandSource({
                async commands() {
                  await opening.promise;

                  return [
                    forwardingCommand({
                      name: "families",
                      description: "Lists them.",
                      action: noop,
                    }),
                  ];
                },
              }),
            ],
          }),
        ],
      }),
    });

    const { answer, readScreen } = stubKeyboard();

    await awaitAll([
      runProgram(late, {
        argv: ["node", "demo"],
        output: scenarioOutput({ detectors: [() => "human"] }),
      }),
      (async () => {
        await answer(
          ["choose a command", "pricing families"],
          ["Still searching", ...moves],
        );

        opening.resolve(undefined);

        await answer(["pricing families  Lists them.", enter], [chosen, end]);
      })(),
    ]);

    expect(readScreen()).toContain(chosen);
  });

  test.each([
    {
      group: "a group holding others",
      args: [],
      marked: true,
    },
    {
      group: "a group holding no others",
      args: ["run"],
      marked: false,
    },
  ])(
    "marks plumbing commands found from $group: $marked",
    async ({ args, marked }) => {
      const scripts = program({
        root: command({
          name: "demo",
          subcommands: [
            command({
              name: "run",
              subcommands: [
                command({
                  name: "dump",
                  annotations: [plumbing],
                  action: noop,
                }),
              ],
            }),
          ],
        }),
      });

      const { answer, readScreen } = stubKeyboard();

      await awaitAll([
        runProgram(scripts, {
          argv: ["node", "demo", ...args],
          output: scenarioOutput({ detectors: [() => "human"] }),
        }),
        answer(["choose a command", "dum"], ["dump", end]),
      ]);

      expect(includes(readScreen(), "(plumbing)")).toBe(marked);
    },
  );

  test.each([
    ["Escape", escape],
    ["Ctrl-D", end],
  ])("%s at the root runs nothing and succeeds", async (_name, key) => {
    const { answer, readOutput, setRawMode } = stubKeyboard();

    await awaitAll([run([]), answer(["choose a command", key])]);

    expect(readOutput()).toBe("");
    expect(process.exitCode).toBeUndefined();
    expect(setRawMode).toHaveBeenLastCalledWith(false);
  });

  test("Ctrl-C interrupts the run, the terminal restored", async () => {
    const controller = new AbortController();

    const kill = vi.spyOn(process, "kill").mockImplementation(() => {
      controller.abort();

      return true;
    });

    const { answer, setRawMode } = stubKeyboard();

    await awaitAll([
      run([], { signal: controller.signal }),
      answer(["choose a command", enter], ["<who>", interrupt]),
    ]);

    expect(kill).toHaveBeenCalledExactlyOnceWith(process.pid, "SIGINT");
    expect(process.exitCode).toBe(130);
    expect(setRawMode).toHaveBeenLastCalledWith(false);

    kill.mockRestore();
  });

  test.each([
    {
      when: "for an agent",
      args: [],
      detected: "agent",
    },
    {
      when: "for an agent asking for people's output",
      args: ["--output", "human"],
      detected: "agent",
    },
    {
      when: "printing JSON",
      args: ["--output", "json"],
      detected: "human",
    },
    {
      when: "with another error",
      args: ["--bogus"],
      detected: "human",
    },
    {
      when: "without a terminal to read",
      args: [],
      detected: "human",
      isTTY: false,
    },
  ])(
    "a run $when fails as before",
    async ({ args, detected, isTTY = true }) => {
      const { input, readScreen, setRawMode } = stubKeyboard();

      input.isTTY = isTTY;

      await run(["db", ...args], { detected });

      expect(process.exitCode).toBe(1);
      expect(readScreen()).toMatch(/no command given|--bogus/u);
      expect(setRawMode).not.toHaveBeenCalled();
    },
  );
});
