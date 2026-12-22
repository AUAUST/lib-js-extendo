import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";

import {
  argument,
  command,
  commandMount,
  commandSource,
  program as declareProgram,
  option,
  type CommandDeclaration,
  type CommandEntry,
  type CommandSource,
  type Source,
} from "#core";
import { runProgram } from "#core/operations/runProgram.ts";
import { directorySource } from "#discovery";
import { defaultExtensions, helpNotes } from "#extensions";
import { getFixture } from "#tests/helpers/getFixture.ts";
import { useFailingProgram } from "#tests/helpers/useFailingProgram.ts";

const { getReporter, printed } = useFailingProgram();

function createCommand(name: string, action = vi.fn()) {
  return command({
    name,
    action: () => {
      return Promise.resolve(action);
    },
  });
}

function createLoader(...commands: CommandDeclaration[]) {
  return vi.fn<() => Promise<readonly CommandDeclaration[] | CommandSource>>(
    () => {
      return Promise.resolve(commands);
    },
  );
}

function runRoot(root: CommandDeclaration, ...args: string[]) {
  return runProgram(declareProgram({ root }), {
    extensions: defaultExtensions,
    output: getReporter().output,
    argv: ["node", "program", ...args],
  });
}

function run(
  subcommands: readonly Source<CommandEntry | CommandSource>[],
  ...args: string[]
) {
  return runRoot(command({ name: "program", subcommands }), ...args);
}

describe("command loaders", () => {
  test("reads no other form of a group once an inline command matches", async () => {
    const load = vi.fn(() => Promise.resolve(createCommand("y")));
    const loader = createLoader(createCommand("z"));
    const generated = vi.fn();

    async function* generate() {
      generated();

      await Promise.resolve();

      yield createCommand("w");
    }

    const action = vi.fn();

    const subcommands = [
      commandMount({
        name: "y",
        origin: "y.ts",
        load,
      }),
      loader,
      generate(),
      createCommand("x", action),
    ];

    await run(subcommands.toReversed(), "x");

    expect(action).toHaveBeenCalledOnce();
    expect(load).not.toHaveBeenCalled();
    expect(loader).not.toHaveBeenCalled();
    expect(generated).not.toHaveBeenCalled();

    await run(subcommands, "--help");

    expect(printed()).toContain("commands  y, z, w, x, help");
  });

  test("reads a generator once to route through it, then to suggest from it", async () => {
    const generated = vi.fn();

    function* generate() {
      generated();

      yield createCommand("greet");

      yield createLoader(createCommand("wave"));
    }

    await run([generate()], "gret");

    expect(generated).toHaveBeenCalledOnce();
    expect(printed()).toContain("unknown command 'gret'");
    expect(printed()).toContain("greet");
  });

  test("loads one declaration of a hundred mounts", async () => {
    const load = vi.fn((name: string) => Promise.resolve(createCommand(name)));

    await run(
      Array.from({ length: 100 }, (_, index) => {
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
    expect(process.exitCode).toBeUndefined();
  });

  test("calls no later loader once an earlier one provides the name", async () => {
    const action = vi.fn();
    const later = createLoader(createCommand("y"));

    await run([createLoader(createCommand("x", action)), later], "x");

    expect(action).toHaveBeenCalledOnce();
    expect(later).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();
  });

  test.each([
    ["help", "x"],
    ["x", "--help"],
  ])(
    "calls loaders only up to the one a help target comes from (%s %s)",
    async (...args) => {
      const later = createLoader(createCommand("y"));

      await run([createLoader(createCommand("x")), later], ...args);

      expect(later).not.toHaveBeenCalled();
      expect(process.exitCode).toBeUndefined();
    },
  );

  test("fails --help on a name two loaders provide, while a run matches the first", async () => {
    const action = vi.fn();

    const loaders = [
      createLoader(createCommand("x", action)),
      createLoader(createCommand("x")),
    ];

    await run(loaders, "--help");

    expect(printed()).toContain(
      "The 'x' command in 'program' comes from both the loader at position 1 and the loader at position 2",
    );

    expect(process.exitCode).toBe(1);

    process.exitCode = undefined;

    await run(loaders, "x");

    expect(action).toHaveBeenCalledOnce();
    expect(process.exitCode).toBeUndefined();
  });

  test("lists a name a shadowable source provides once, from the earlier subcommand", async () => {
    const shadowable = vi.fn<
      () => Promise<readonly CommandDeclaration[] | CommandSource>
    >(() => {
      return Promise.resolve(
        commandSource({
          commands: [createCommand("x"), createCommand("z")],
          shadowable: true,
        }),
      );
    });

    await run([createCommand("x"), shadowable], "--help");

    expect(process.exitCode).toBeUndefined();
    expect(printed()).toContain("commands  x, z, help");
  });

  test("yields a shadowed command's aliases with its name", async () => {
    const shadowed = vi.fn();

    const shadowable = vi.fn<
      () => Promise<readonly CommandDeclaration[] | CommandSource>
    >(() => {
      return Promise.resolve(
        commandSource({
          commands: [
            command({
              name: "x",
              aliases: ["w"],
              action: () => {
                return Promise.resolve(shadowed);
              },
            }),
          ],
          shadowable: true,
        }),
      );
    });

    await run(
      [createCommand("x"), shadowable, createLoader(createCommand("w"))],
      "w",
    );

    expect(shadowed).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();

    await run(
      [createCommand("x"), shadowable, createLoader(createCommand("w"))],
      "--help",
    );

    expect(printed()).not.toContain("comes from both");
    expect(process.exitCode).toBeUndefined();
  });

  test("reports a failing loader after the usage error of a name no other source provides", async () => {
    await run(
      [
        () => {
          return Promise.reject(new Error("unreadable"));
        },
      ],
      "x",
    );

    expect(printed()).toContain(
      "unknown command 'x'\nThe loader at position 1 of 'program' failed to load\nCaused by: unreadable",
    );

    expect(process.exitCode).toBe(1);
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
          return Promise.resolve(() => {});
        },
      }),
      commandSource({ label: "extensions", commands: fail }),
    ];

    test("naming each failing loader and layer", async () => {
      await run(subcommands, "--help");

      expect(printed()).toContain(
        "The extensions loader of 'program' failed to load\nThe options of 'program leaf' failed to load\nCaused by: invalid config",
      );

      expect(printed().match(/Caused by: invalid config/gu)).toHaveLength(1);
      expect(process.exitCode).toBeUndefined();
    });

    test("printing a command's help past its failing layer", async () => {
      await run(subcommands, "leaf", "--help");

      expect(printed()).toContain("--kept");

      expect(printed()).toContain(
        "The options of 'program leaf' failed to load\nCaused by: invalid config",
      );

      expect(process.exitCode).toBeUndefined();
    });

    test("failing a run of that command with the layer's error", async () => {
      await run(subcommands, "leaf");

      expect(printed()).toContain("invalid config");
      expect(process.exitCode).toBe(1);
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

      await runRoot(root, "x");

      await settle();

      expect(action).toHaveBeenCalledOnce();
      expect(process.exitCode).toBeUndefined();
      expect(unhandled).not.toHaveBeenCalled();
    });

    test("reporting it once read", async () => {
      const root = createRoot(vi.fn());

      await settle();

      await runRoot(root, "nope");

      await settle();

      expect(printed()).toContain(
        "The extensions loader of 'program' failed to load",
      );

      expect(printed()).toContain("Caused by: unreadable");
      expect(process.exitCode).toBe(1);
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
      await run(subcommands, "--help");

      expect(printed()).toContain("commands  w, x, help");

      expect(
        printed().match(
          /The loader at position 2 of 'program' failed to load/gu,
        ),
      ).toHaveLength(1);

      expect(process.exitCode).toBeUndefined();
    });

    test("reports the usage error, then the failure", async () => {
      await run(subcommands, "y");

      expect(printed()).toMatch(
        /unknown command 'y'(?:.*)\nThe loader at position 2 of 'program' failed to load\nCaused by: unreadable/u,
      );

      expect(process.exitCode).toBe(1);
    });

    test("fails a name a later source provides with the loader's error", async () => {
      await run(subcommands, "x");

      expect(printed()).toContain(
        "The loader at position 2 of 'program' failed to load\nCaused by: unreadable",
      );

      expect(printed()).not.toContain("unknown command");
      expect(action).not.toHaveBeenCalled();
      expect(process.exitCode).toBe(1);
    });

    test("runs a name an earlier source provides", async () => {
      await run(subcommands, "w");

      expect(process.exitCode).toBeUndefined();
    });
  });
});

const scripts = directorySource({
  directories: [getFixture("programs/scripts"), getFixture("programs/missing")],
  entry: "index.ts",
  executable: "executable.ts",
});

describe("directory sources", () => {
  test("runs the program a subdirectory's entry default-exports, named after it", async () => {
    await run([scripts], "greet");

    expect(printed()).toBe("greeted");
    expect(process.exitCode).toBeUndefined();
  });

  test("runs a subdirectory's executable as its own process with the rest of argv", async () => {
    await run([scripts], "spawned", "3");

    expect(process.exitCode).toBe(3);
  });

  test("resolves a subdirectory's executable unchainable", async () => {
    await run([scripts], "spawned", "0", "--next", "greet");

    expect(printed()).not.toContain("greeted");
    expect(process.exitCode).toBe(1);
  });

  test("reports an entry default-exporting no program as a command error", async () => {
    await run(
      [
        directorySource({
          directories: [getFixture("programs/invalid")],
          entry: "index.ts",
          executable: "executable.ts",
        }),
      ],
      "broken",
    );

    expect(printed()).toContain(
      "The 'broken' command of 'program' failed to load from",
    );

    expect(printed()).toContain("default-exports no program");
    expect(process.exitCode).toBe(1);
  });

  test("isolates an entry failing to load from every other command", async () => {
    const mixed = directorySource({
      directories: [
        getFixture("programs/invalid"),
        getFixture("programs/scripts"),
      ],
      entry: "index.ts",
      executable: "executable.ts",
    });

    await run([mixed], "--help");

    expect(printed()).toContain("commands  greet, spawned, help");
    expect(printed()).toContain("default-exports no program");
    expect(process.exitCode).toBeUndefined();

    await run([mixed], "nope");

    expect(printed()).toMatch(
      /unknown command 'nope'\nThe 'broken' command of 'program' failed to load from .+\nCaused by: .+ default-exports no program/u,
    );

    expect(process.exitCode).toBe(1);
  });

  test("lists only subdirectories holding an entry or an executable", async () => {
    await run([scripts], "--help");

    expect(printed()).toContain("commands  greet, spawned, help");
  });

  test("loads a mount only once routing matches it", async () => {
    let loads = 0;

    const mounted = commandMount({
      name: "y",
      origin: "the y module",
      load() {
        loads += 1;

        return Promise.resolve(
          command({
            name: "y",
            action: () => {
              return Promise.resolve(() => {});
            },
          }),
        );
      },
    });

    await runProgram(
      declareProgram({
        root: command({
          name: "program",
          subcommands: [
            command({
              name: "x",
              action: () => {
                return Promise.resolve(() => {});
              },
            }),
            mounted,
          ],
        }),
      }),
      { output: getReporter().output, argv: ["node", "program", "x"] },
    );

    expect(loads).toBe(0);
  });

  test("names a mount by its origin in a conflict", async () => {
    await run(
      [
        () => {
          return Promise.resolve(
            command({
              name: "greet",
              action: () => {
                return Promise.resolve(() => {});
              },
            }),
          );
        },
        scripts,
      ],
      "--help",
    );

    expect(printed()).toContain(
      `The 'greet' command in 'program' comes from both the loader at position 1 and ${getFixture("programs/scripts/greet/index.ts")}`,
    );
  });
});
