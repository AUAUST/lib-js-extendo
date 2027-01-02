import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";

import {
  argument,
  command,
  commandMount,
  commandSource,
  option,
  program,
  type CommandDeclaration,
  type CommandSource,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { captureProgram } from "@auaust/extendo/testing";
import { from, toReversed } from "@auaust/toolkit/array";
import { toPromise } from "@auaust/toolkit/async";

import { runSubcommands } from "#tests/helpers/runSubcommands.ts";

function createCommand(name: string, action = vi.fn()) {
  return command({
    name,
    action: () => {
      return toPromise(action);
    },
  });
}

function createLoader(...commands: CommandDeclaration[]) {
  return vi.fn<() => Promise<readonly CommandDeclaration[] | CommandSource>>(
    () => {
      return toPromise(commands);
    },
  );
}

function runRoot(root: CommandDeclaration, ...args: string[]) {
  return captureProgram(program({ root }), args);
}

describe("command loaders", () => {
  test("reads no other form of a group once an inline command matches", async () => {
    const load = vi.fn(() => toPromise(createCommand("y")));
    const loader = createLoader(createCommand("z"));
    const action = vi.fn();

    const subcommands = [
      commandMount({
        name: "y",
        origin: "y.ts",
        load,
      }),
      loader,
      createCommand("x", action),
    ];

    await runSubcommands(toReversed(subcommands), "x");

    expect(action).toHaveBeenCalledOnce();
    expect(load).not.toHaveBeenCalled();
    expect(loader).not.toHaveBeenCalled();

    const help = await runSubcommands(subcommands, "--help");

    expect(help.output).toContain("commands  y, z, x, help");
  });

  test("reads a source once to route through it, then to suggest from it", async () => {
    const nested = createLoader(createCommand("wave"));

    const load = vi.fn(() => {
      return toPromise([createCommand("greet"), nested]);
    });

    const { output } = await runSubcommands([load], "gret");

    expect(load).toHaveBeenCalledOnce();
    expect(nested).toHaveBeenCalledOnce();
    expect(output).toContain("unknown command 'gret'");
    expect(output).toContain("greet");
  });

  test("loads one declaration of a hundred mounts", async () => {
    const load = vi.fn((name: string) => toPromise(createCommand(name)));

    const { exitCode } = await runSubcommands(
      from({ length: 100 }, (_, index) => {
        const name = `command-${index}`;

        return commandMount({
          name,
          origin: name,
          load: () => load(name),
        });
      }),
      "command-99",
    );

    expect(load.mock.calls).toEqual([["command-99"]]);
    expect(exitCode).toBe(0);
  });

  test("calls no later loader once an earlier one provides the name", async () => {
    const action = vi.fn();
    const later = createLoader(createCommand("y"));

    const { exitCode } = await runSubcommands(
      [createLoader(createCommand("x", action)), later],
      "x",
    );

    expect(action).toHaveBeenCalledOnce();
    expect(later).not.toHaveBeenCalled();
    expect(exitCode).toBe(0);
  });

  test.each([
    ["help", "x"],
    ["x", "--help"],
  ])(
    "calls loaders only up to the one a help target comes from (%s %s)",
    async (...args) => {
      const later = createLoader(createCommand("y"));

      const { exitCode } = await runSubcommands(
        [createLoader(createCommand("x")), later],
        ...args,
      );

      expect(later).not.toHaveBeenCalled();
      expect(exitCode).toBe(0);
    },
  );

  test("fails --help on a name two loaders provide, while a run matches the first", async () => {
    const action = vi.fn();

    const loaders = [
      createLoader(createCommand("x", action)),
      createLoader(createCommand("x")),
    ];

    const { output, exitCode } = await runSubcommands(loaders, "--help");

    expect(output).toContain(
      "The 'x' command in 'program' comes from both the loader at position 1 and the loader at position 2",
    );

    expect(exitCode).toBe(1);

    const rerun = await runSubcommands(loaders, "x");

    expect(action).toHaveBeenCalledOnce();
    expect(rerun.exitCode).toBe(0);
  });

  test("fails --help on a name a shadowable source provides twice, around a source it nests", async () => {
    const { output, exitCode } = await runSubcommands(
      [
        commandSource({
          label: "scripts",
          shadowable: true,
          commands: [
            createCommand("x"),
            commandSource({ commands: createCommand("y") }),
            createCommand("x"),
          ],
        }),
      ],
      "--help",
    );

    expect(output).toContain(
      "The 'x' command in 'program' comes twice from the scripts loader",
    );

    expect(exitCode).toBe(1);
  });

  test("lists a name a shadowable source provides once, from the earlier subcommand", async () => {
    const shadowable = vi.fn<
      () => Promise<readonly CommandDeclaration[] | CommandSource>
    >(() => {
      return toPromise(
        commandSource({
          commands: [createCommand("x"), createCommand("z")],
          shadowable: true,
        }),
      );
    });

    const {
      output,
      exitCode,
    } = await runSubcommands([createCommand("x"), shadowable], "--help");

    expect(exitCode).toBe(0);
    expect(output).toContain("commands  x, z, help");
  });

  test("yields a shadowed command's aliases with its name", async () => {
    const shadowed = vi.fn();

    const shadowable = vi.fn<
      () => Promise<readonly CommandDeclaration[] | CommandSource>
    >(() => {
      return toPromise(
        commandSource({
          commands: [
            command({
              name: "x",
              aliases: ["w"],
              action: () => {
                return toPromise(shadowed);
              },
            }),
          ],
          shadowable: true,
        }),
      );
    });

    const { exitCode } = await runSubcommands(
      [createCommand("x"), shadowable, createLoader(createCommand("w"))],
      "w",
    );

    expect(shadowed).not.toHaveBeenCalled();
    expect(exitCode).toBe(0);

    const rerun = await runSubcommands(
      [createCommand("x"), shadowable, createLoader(createCommand("w"))],
      "--help",
    );

    expect(rerun.output).not.toContain("comes from both");
    expect(rerun.exitCode).toBe(0);
  });

  test("reports a failing loader after the usage error of a name no other source provides", async () => {
    const { output, exitCode } = await runSubcommands(
      [
        () => {
          return Promise.reject(new Error("unreadable"));
        },
      ],
      "x",
    );

    expect(output).toContain(
      "unknown command 'x'\nThe loader at position 1 of 'program' failed to load\nCaused by: unreadable",
    );

    expect(exitCode).toBe(1);
  });

  describe("reports the failures sharing a cause once", () => {
    const cause = new Error("invalid config");

    function fail() {
      return Promise.reject(cause);
    }

    const subcommands = [
      command({
        name: "leaf",
        options: [option({ name: "kept", type: "boolean" }), fail],
        action: () => {
          return toPromise(() => {});
        },
      }),
      commandSource({ label: "extensions", commands: fail }),
    ];

    test("naming each failing loader and layer", async () => {
      const { output, exitCode } = await runSubcommands(subcommands, "--help");

      expect(output).toContain(
        "The extensions loader of 'program' failed to load\nThe options of 'program leaf' failed to load\nCaused by: invalid config",
      );

      expect(output.match(/Caused by: invalid config/gu)).toHaveLength(1);
      expect(exitCode).toBe(0);
    });

    test("printing a command's help past its failing layer", async () => {
      const {
        output,
        exitCode,
      } = await runSubcommands(subcommands, "leaf", "--help");

      expect(output).toContain("--kept");

      expect(output).toContain(
        "The options of 'program leaf' failed to load\nCaused by: invalid config",
      );

      expect(exitCode).toBe(0);
    });

    test("failing a run of that command with the layer's error", async () => {
      const { output, exitCode } = await runSubcommands(subcommands, "leaf");

      expect(output).toContain("invalid config");
      expect(exitCode).toBe(1);
    });
  });

  describe("fails a rejected promise only where it is read", () => {
    const unhandled = vi.fn();

    beforeEach(() => {
      process.on("unhandledRejection", unhandled);

      onTestFinished(() => {
        process.off("unhandledRejection", unhandled);
      });
    });

    function reject() {
      return Promise.reject(new Error("unreadable"));
    }

    async function settle() {
      await new Promise((resolve) => {
        setImmediate(resolve);
      });
    }

    function createRoot(action: () => void) {
      return command({
        name: "program",
        subcommands: [
          command({
            name: "x",
            description: reject(),
            annotations: [helpNotes({ consider: reject(), after: reject() })],
            options: [
              option({
                name: "note",
                type: "string",
                description: reject(),
              }),
            ],
            action,
          }),
          command({
            name: "y",
            arguments: [
              argument({ name: "size", choices: reject() }),
              reject(),
            ],
            options: [
              option({
                name: "color",
                type: "string",
                choices: reject(),
              }),
              reject(),
            ],
            action: reject(),
          }),
          commandMount({
            name: "z",
            origin: "z.ts",
            load: reject(),
          }),
          commandSource({ label: "extensions", commands: reject() }),
          () => {
            return [createCommand("w"), [reject()]];
          },
          reject(),
          [reject()],
        ],
      });
    }

    test("leaving a run that reads none untouched", async () => {
      const action = vi.fn();
      const root = createRoot(action);

      await settle();

      const { exitCode } = await runRoot(root, "x");

      await settle();

      expect(action).toHaveBeenCalledOnce();
      expect(exitCode).toBe(0);
      expect(unhandled).not.toHaveBeenCalled();
    });

    test("reporting it once read", async () => {
      const root = createRoot(vi.fn());

      await settle();

      const { output, exitCode } = await runRoot(root, "nope");

      await settle();

      expect(output).toContain(
        "The extensions loader of 'program' failed to load",
      );

      expect(output).toContain("Caused by: unreadable");
      expect(exitCode).toBe(1);
      expect(unhandled).not.toHaveBeenCalled();
    });
  });

  describe("isolates a failing loader from every other source", () => {
    const action = vi.fn();

    const subcommands = [
      createCommand("w"),
      () => {
        return Promise.reject(new Error("unreadable"));
      },
      createLoader(createCommand("x", action)),
    ];

    test("lists every other source's commands, warning once", async () => {
      const { output, exitCode } = await runSubcommands(subcommands, "--help");

      expect(output).toContain("commands  w, x, help");

      expect(
        output.match(/The loader at position 2 of 'program' failed to load/gu),
      ).toHaveLength(1);

      expect(exitCode).toBe(0);
    });

    test("reports the usage error, then the failure", async () => {
      const { output, exitCode } = await runSubcommands(subcommands, "y");

      expect(output).toMatch(
        /unknown command 'y'(?:.*)\nThe loader at position 2 of 'program' failed to load\nCaused by: unreadable/u,
      );

      expect(exitCode).toBe(1);
    });

    test("fails a name a later source provides with the loader's error", async () => {
      const { output, exitCode } = await runSubcommands(subcommands, "x");

      expect(output).toContain(
        "The loader at position 2 of 'program' failed to load\nCaused by: unreadable",
      );

      expect(output).not.toContain("unknown command");
      expect(action).not.toHaveBeenCalled();
      expect(exitCode).toBe(1);
    });

    test("runs a name an earlier source provides", async () => {
      const { exitCode } = await runSubcommands(subcommands, "w");

      expect(exitCode).toBe(0);
    });
  });
});

test.each([
  [
    "failing",
    () => {
      throw new Error("registry down");
    },
    /failed to load\nCaused by: registry down/u,
  ],
  [
    "answering another name",
    () => command({ name: "other", action() {} }),
    /The registry loader of 'tool' finds the 'other' command for 'deploy'/u,
  ],
  [
    "answering no command",
    () => JSON.parse("{}"),
    /finds a value that is no command for 'deploy'/u,
  ],
])(
  "states why a name is unknown when its finder is %s",
  async (_case, find, message) => {
    const { output, exitCode } = await captureProgram(
      program({
        root: command({
          name: "tool",
          subcommands: commandSource({
            commands: [],
            label: "registry",
            find,
          }),
        }),
      }),
      ["deploy"],
    );

    expect(output).toMatch(/^unknown command 'deploy'\n/u);
    expect(output).toMatch(message);
    expect(exitCode).toBe(1);
  },
);
