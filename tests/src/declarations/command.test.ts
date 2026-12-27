import { describe, expect, test, vi } from "vitest";

import {
  argument,
  command,
  commandMount,
  commandSource,
  CommandUsageError,
  forwardingCommand,
  option,
  program,
  type CommandDeclaration,
  type CommandPath,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { captureProgram } from "@auaust/extendo/testing";
import { toPromise } from "@auaust/toolkit/async";
import { trim } from "@auaust/toolkit/string";

import { runDefinition } from "#tests/helpers/runDefinition.ts";

function run(declaration: CommandDeclaration, ...args: string[]) {
  return runDefinition(
    command({ name: "program", subcommands: [declaration] }),
    ...args,
  );
}

describe("command", () => {
  test("loads its action only when it runs, with the values parse returns", async () => {
    const action = vi.fn();

    const load = vi.fn(() => toPromise(action));

    const leaf = command({
      name: "leaf",
      arguments: [argument({ name: "count", parse: Number })],
      options: [
        option({
          name: "loud",
          type: "boolean",
          default: false,
        }),
      ],
      action: load,
      parse(count, { loud }, _invocation) {
        return [count, loud];
      },
    });

    const running = run(leaf, "leaf", "3", "--loud");

    expect(load).not.toHaveBeenCalled();

    await running;

    expect(load).toHaveBeenCalledOnce();
    expect(action).toHaveBeenCalledWith(3, true);
  });

  test("calls an action written inline once with the command's values, loaded arguments and options included", async () => {
    const received: unknown[] = [];

    await run(
      command({
        name: "leaf",
        arguments: [
          argument({ name: "first" }),
          () => {
            return toPromise([argument({ name: "second" })]);
          },
        ],
        options: () => {
          return [option({ name: "extra", type: "boolean" })];
        },
        action(...values) {
          received.push(values);
        },
      }),
      "leaf",
      "a",
      "b",
      "--extra",
    );

    expect(received).toEqual([["a", "b", { extra: true }]]);
  });

  test("takes promises and module namespaces in every slot", async () => {
    const received: unknown[] = [];

    function createModule<T>(value: T) {
      const namespace = { default: value };

      Object.defineProperty(namespace, "__esModule", { value: true });

      return namespace;
    }

    const root = command({
      name: "program",
      subcommands: [
        toPromise(
          createModule([
            command({
              name: "leaf",
              description: createModule("a module's description"),
              annotations: [
                helpNotes({
                  consider: toPromise("a promised consideration"),
                }),
              ],
              arguments: [
                toPromise([
                  argument({
                    name: "size",
                    choices: createModule(["small", "large"]),
                  }),
                ]),
              ],
              options: createModule([
                option({
                  name: "color",
                  type: "string",
                  choices: () => toPromise(["red", "blue"]),
                }),
              ]),
              action: createModule((...values: unknown[]) => {
                received.push(values);
              }),
            }),
          ]),
        ),
      ],
    });

    await runDefinition(root, "leaf", "small", "--color", "red");

    expect(received).toEqual([["small", { color: "red" }]]);

    await expect(
      runDefinition(root, "leaf", "small", "--color", "green"),
    ).rejects.toThrow("Allowed choices are red, blue.");

    await expect(runDefinition(root, "leaf", "medium")).rejects.toThrow(
      "Allowed choices are small, large.",
    );

    const { output: help } = await runDefinition(root, "leaf", "--help");

    expect(help).toContain("a module's description");
    expect(help).toContain("a promised consideration");
    expect(help).toContain("red, blue");
  });

  test("loads its texts for help alone", async () => {
    const describeLeaf = vi.fn(() => toPromise("a loaded description"));

    const leaf = command({
      name: "leaf",
      description: describeLeaf,
      options: [
        option({
          name: "extra",
          type: "boolean",
          description: describeLeaf,
        }),
      ],
      annotations: [helpNotes({ after: describeLeaf })],
      action() {},
    });

    await run(leaf, "leaf");

    expect(describeLeaf).not.toHaveBeenCalled();

    const { output } = await run(leaf, "leaf", "--help");

    expect(output).toContain("a loaded description");
  });

  test("requires parse when the declared values do not fit the action", () => {
    // @ts-expect-error the action takes a number, the argument declares a string
    command({
      name: "leaf",
      arguments: [argument({ name: "count" })],
      action() {
        return toPromise((count: number) => count);
      },
    });

    // @ts-expect-error a command declaring nothing passes no options
    command({
      name: "leaf",
      action() {
        return toPromise((options: { loud: boolean }) => options);
      },
    });
  });

  test("takes no function loading a single command by its type, yet runs one", async () => {
    const action = vi.fn();
    const leaf = command({ name: "leaf", action });
    const source = commandSource({ commands: [leaf] });

    // @ts-expect-error a function loads a list, never one command
    const single = command({ name: "root", subcommands: [() => leaf] });

    command({
      name: "root",
      // @ts-expect-error nor does the default export of the module it loads
      subcommands: () => toPromise({ default: leaf }),
    });

    // @ts-expect-error nor a function of a command source
    commandSource({ commands: () => toPromise(leaf) });

    command({
      name: "root",
      subcommands: [
        leaf,
        source,
        () => {
          return [leaf, () => toPromise([leaf])];
        },
        () => toPromise({ default: source }),
      ],
    });

    await run(single, "root", "leaf");

    expect(action).toHaveBeenCalledOnce();
  });

  test("rejects an option loaded among its arguments and an argument among its options", async () => {
    const action = vi.fn();

    const misplacedOption = command({
      name: "leaf",
      // @ts-expect-error an option is no argument
      arguments: () => option({ name: "extra", type: "string" }),
      action,
    });

    const misplacedArgument = command({
      name: "leaf",
      // @ts-expect-error an argument is no option
      options: () => argument({ name: "extra" }),
      action,
    });

    await expect(run(misplacedOption, "leaf", "a")).rejects.toThrow(
      "The arguments of the leaf command load a value that is no argument",
    );

    await expect(run(misplacedArgument, "leaf")).rejects.toThrow(
      "The options of the leaf command load a value that is no option",
    );

    expect(action).not.toHaveBeenCalled();
  });

  test.each([
    {
      placed: "after a variadic one",
      declared: [
        argument({ name: "files", variadic: true }),
        argument({ name: "target" }),
      ],
      message: "The leaf command declares the 'target' argument after the variadic 'files', which takes every value left",
    },
    {
      placed: "required after an optional one",
      declared: [
        argument({ name: "source", optional: true }),
        argument({ name: "target" }),
      ],
      message: "The leaf command declares the required 'target' argument after the optional 'source', which could never be omitted",
    },
  ])("rejects an argument $placed", async ({ declared, message }) => {
    const action = vi.fn();

    const leaf = command({
      name: "leaf",
      arguments: () => declared,
      action,
    });

    await expect(run(leaf, "leaf", "a", "b")).rejects.toThrow(
      new TypeError(message),
    );

    expect(action).not.toHaveBeenCalled();
  });

  test.each(["", "-leaf"])("rejects the unusable name '%s'", (name) => {
    function action() {}

    const message = `A command is named "${name}"`;

    expect(() => command({ name, action })).toThrow(message);

    expect(() => {
      return command({
        name: "leaf",
        aliases: [name],
        action,
      });
    }).toThrow(message);

    expect(() => forwardingCommand({ name, action })).toThrow(message);

    expect(() => {
      return commandMount({
        name,
        origin: "leaf.ts",
        load: () => command({ name: "leaf", action }),
      });
    }).toThrow(message);
  });

  test("rejects an option no argument could give", () => {
    expect(() => option({ name: "--foo", type: "string" })).toThrow(
      'An option is named "--foo"',
    );

    expect(() => {
      // @ts-expect-error a number is no option type
      return option({ name: "foo", type: "number" });
    }).toThrow('The --foo option has the type "number"');

    expect(() => {
      return option({
        name: "foo",
        type: "boolean",
        short: "fo",
      });
    }).toThrow('The --foo option has the short flag "fo"');

    expect(() => {
      return option({
        name: "foo",
        type: "boolean",
        conflicts: ["foo"],
      });
    }).toThrow("The --foo option conflicts with itself");
  });

  test("never starts an action whose run was aborted while it loaded", async () => {
    const controller = new AbortController();

    const action = vi.fn();

    const leaf = command({
      name: "leaf",
      action() {
        controller.abort(new Error("aborted"));

        return toPromise(action);
      },
    });

    const { exitCode } = await captureProgram(
      program({
        root: command({ name: "program", subcommands: [leaf] }),
      }),
      ["leaf"],
      { signal: controller.signal },
    );

    expect(action).not.toHaveBeenCalled();
    expect(exitCode).toBe(130);
  });

  test("rejects an action loader resolving to a plain object", async () => {
    const leaf = command({
      name: "leaf",
      action() {
        return toPromise({ default: vi.fn() });
      },
    });

    await expect(run(leaf, "leaf")).rejects.toThrow(
      new TypeError(
        "The action of the leaf command loads neither a function nor a module whose default export is one",
      ),
    );
  });

  test("rejects a required variadic argument given none", async () => {
    const action = vi.fn();

    await expect(
      run(
        command({
          name: "leaf",
          arguments: [argument({ name: "files", variadic: true })],
          action: () => toPromise(action),
        }),
        "leaf",
      ),
    ).rejects.toThrow(
      new CommandUsageError("missing required argument 'files'"),
    );

    expect(action).not.toHaveBeenCalled();
  });

  test("passes values keyed by option name in camelCase, loaded options and choices to parse", async () => {
    const action = vi.fn();

    const paths: CommandPath[] = [];

    const leaf = command({
      name: "leaf",
      arguments: [
        argument({
          name: "count",
          parse(value) {
            if (Number.isNaN(Number(value))) {
              throw new CommandUsageError("expected a number");
            }

            return Number(value);
          },
        }),
        argument({
          name: "targets",
          optional: true,
          variadic: true,
          choices: () => toPromise(["a", "b"]),
        }),
      ],
      options: [
        option({
          name: "dry-run",
          type: "boolean",
          default: false,
        }),
        (path: CommandPath) => {
          paths.push(path);

          return [option({ name: "extra-flag", type: "boolean" })];
        },
      ],
      action: () => toPromise(action),
      parse(count, targets, options, invocation) {
        return [count, targets, options, invocation];
      },
    });

    await run(leaf, "leaf", "3", "a", "--dry-run", "--extra-flag");

    expect(paths).toEqual([["leaf"]]);

    expect(action).toHaveBeenCalledWith(
      3,
      ["a"],
      {
        dryRun: true,
        extraFlag: true,
      },
      {
        path: ["leaf"],
      },
    );

    await expect(run(leaf, "leaf", "3", "c")).rejects.toThrow(
      "Allowed choices are a, b.",
    );

    await expect(run(leaf, "leaf", "x")).rejects.toThrow("expected a number");
  });

  test("prints the usage error its parse throws alone", async () => {
    const leaf = command({
      name: "leaf",
      action: vi.fn(),
      parse() {
        throw new CommandUsageError("give one or the other");
      },
    });

    const {
      exitCode,
      output,
    } = await captureProgram(program({ root: leaf }), []);

    expect(trim(output)).toBe("give one or the other");
    expect(exitCode).toBe(1);
  });

  test("fails with the debug hint when an option's parse throws another error", async () => {
    const leaf = command({
      name: "leaf",
      options: [
        option({
          name: "text",
          type: "string",
          parse() {
            throw new Error("unreadable");
          },
        }),
      ],
      action: vi.fn(),
    });

    const {
      exitCode,
      output,
    } = await captureProgram(program({ root: leaf }), ["--text", "a"]);

    expect(output).toContain("unreadable\nRun with --debug");
    expect(exitCode).toBe(1);
  });

  test("hands a forwarding action arguments it cannot change", () => {
    forwardingCommand({
      name: "leaf",
      action(args) {
        // @ts-expect-error the arguments are read-only
        args.push("more");
      },
    });
  });
});

describe("command subcommands", () => {
  function createLoadingProgram() {
    const action = vi.fn();

    const load = vi.fn(() => {
      return toPromise([
        option({
          name: "extra",
          type: "boolean",
          description: "an extra option",
        }),
      ]);
    });

    const root = command({
      name: "program",
      subcommands: [
        command({
          name: "leaf",
          options: [
            option({
              name: "base",
              type: "boolean",
              description: "an option known at registration",
            }),
            load,
          ],
          action: () => toPromise(action),
          parse(options, _invocation) {
            return [options];
          },
        }),
        command({ name: "other", action: () => toPromise(() => {}) }),
      ],
    });

    return {
      action,
      load,
      run(...args: string[]) {
        return runDefinition(root, ...args);
      },
    };
  }

  test("loads the action of the group itself only when no subcommand is named", async () => {
    const own = vi.fn();

    const load = vi.fn(() => toPromise(own));

    const leaf = vi.fn();

    const root = command({
      name: "program",
      subcommands: [command({ name: "leaf", action: () => toPromise(leaf) })],
      action: load,
    });

    await runDefinition(root, "leaf");

    expect(leaf).toHaveBeenCalledOnce();
    expect(load).not.toHaveBeenCalled();

    await runDefinition(root);

    expect(load).toHaveBeenCalledOnce();
    expect(own).toHaveBeenCalledWith();
  });

  test("loads a command's options once before it parses, and never for a sibling", async () => {
    const { action, load, run } = createLoadingProgram();

    await run("other");

    expect(load).not.toHaveBeenCalled();

    await run("leaf", "--extra");

    expect(load).toHaveBeenCalledOnce();

    expect(action).toHaveBeenLastCalledWith({ base: undefined, extra: true });
  });

  test.each([[["leaf", "--help"]], [["help", "leaf"]]])(
    "shows the loaded options in the help of %j",
    async (args) => {
      const { run } = createLoadingProgram();

      const { output } = await run(...args);

      expect(output).toContain("--extra");
    },
  );

  test("rejects an unknown command name in a help path", async () => {
    const { run } = createLoadingProgram();

    await expect(run("help", "nope")).rejects.toThrow(
      new CommandUsageError("unknown command 'nope'"),
    );
  });

  test("rejects an options loader resolving to a plain object", async () => {
    const leaf = command({
      name: "leaf",
      // @ts-expect-error a plain object is no option
      options: [() => toPromise({})],
      action: () => toPromise(() => {}),
    });

    await expect(run(leaf, "leaf")).rejects.toThrow(
      new TypeError(
        "The options of the leaf command load a value that is no option",
      ),
    );
  });
});
