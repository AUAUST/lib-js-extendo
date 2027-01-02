import { describe, expect, test, vi } from "vitest";

import {
  argument,
  command,
  CommandUsageError,
  forwardingCommand,
  option,
  program,
  type CommandDeclaration,
} from "@auaust/extendo";
import { resolveInvocation } from "@auaust/extendo/engine";
import { defaultExtensions } from "@auaust/extendo/extensions";
import { toPromise } from "@auaust/toolkit/async";

function createLeaf(
  load = vi.fn<
    () => Promise<(count: number, note: string, loaded: unknown) => void>
  >(),
) {
  return command({
    name: "leaf",
    aliases: ["l"],
    arguments: [argument({ name: "count", parse: Number })],
    options: [
      option({
        name: "note",
        type: "string",
        required: true,
      }),
      () => {
        return toPromise([option({ name: "loaded", type: "boolean" })]);
      },
    ],
    action: load,
    parse(count, { note, loaded }, _invocation) {
      return [count, note, loaded];
    },
  });
}

const output = { scenarios: ["agent", "json"] };

function resolve(root: CommandDeclaration, ...args: string[]) {
  return resolveInvocation(
    program({
      root,
    }),
    args,
    { output, extensions: defaultExtensions },
  );
}

describe("resolveInvocation", () => {
  test("resolves the path, the action's values and the run options of any level, loading no action", async () => {
    const load = vi.fn<
      () => Promise<(count: number, note: string, loaded: unknown) => void>
    >();

    const group = command({ name: "program", subcommands: [createLeaf(load)] });

    await expect(
      resolve(
        group,
        "--quiet",
        "l",
        "3",
        "--note",
        "hi",
        "--loaded",
        "--output",
        "json",
      ),
    ).resolves.toMatchObject({
      kind: "invocation",
      path: ["leaf"],
      parameters: [3, "hi", true],
      values: {
        quiet: true,
        output: "json",
        verbose: undefined,
      },
    });

    expect(load).not.toHaveBeenCalled();
  });

  test("fails on a run option given twice with different values, at any level", async () => {
    const group = command({ name: "program", subcommands: [createLeaf()] });

    const resolution = await resolve(
      group,
      "--output",
      "json",
      "leaf",
      "3",
      "--note",
      "hi",
      "--output",
      "json",
      "--output",
      "agent",
    );

    expect(resolution.kind === "failure" && resolution.errors).toEqual([
      new CommandUsageError(
        "option '--output <scenario>' argument 'agent' disagrees with 'json' given earlier in the run",
      ),
    ]);
  });

  test("applies a run option given after --help, ignoring every other token there", async () => {
    const group = command({ name: "program", subcommands: [createLeaf()] });

    await expect(
      resolve(group, "leaf", "--help", "--bogus", "3", "--output", "json"),
    ).resolves.toMatchObject({
      kind: "takeOver",
      path: ["leaf"],
      extension: { name: "help" },
      values: { output: "json" },
    });
  });

  test("reports every usage error the arguments hold", async () => {
    const group = command({ name: "program", subcommands: [createLeaf()] });

    const resolution = await resolve(
      group,
      "--quiet",
      "leaf",
      "--bogus",
      "--verbose",
      "--output",
      "rich",
    );

    expect(resolution).toMatchObject({ kind: "failure", path: ["leaf"] });

    expect(resolution.kind === "failure" && resolution.errors).toEqual([
      new CommandUsageError("unknown option '--bogus'"),
      new CommandUsageError(
        "option '--output <scenario>' argument 'rich' is invalid. Allowed choices are agent, json.",
      ),
      new CommandUsageError("required option '--note <value>' not specified"),
      new CommandUsageError("missing required argument 'count'"),
      new CommandUsageError(
        "option '--quiet' cannot be used with option '--verbose'",
      ),
    ]);
  });

  test.each([
    ["before the command", ["--quiet", "strict", "--exact"]],
    ["before the option", ["strict", "--quiet", "--exact"]],
    ["after the option", ["strict", "--exact", "--quiet"]],
  ])(
    "rejects a run option conflicting with the command's, given %s",
    async (_place, args) => {
      const group = command({
        name: "program",
        subcommands: [
          command({
            name: "strict",
            options: [
              option({
                name: "exact",
                type: "boolean",
                conflicts: ["quiet"],
              }),
            ],
            action: vi.fn(),
          }),
        ],
      });

      const resolution = await resolve(group, ...args);

      expect(resolution.kind === "failure" && resolution.errors).toEqual([
        new CommandUsageError(
          "option '--exact' cannot be used with option '--quiet'",
        ),
      ]);
    },
  );

  test("says where a command's option goes when an unknown one precedes a command's name", async () => {
    const group = command({ name: "program", subcommands: [createLeaf()] });

    await expect(resolve(group, "--bogus", "leaf")).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "unknown option '--bogus': a command's option goes after that command",
        ),
      ],
    });

    await expect(resolve(group, "--quiet=true", "leaf")).resolves.toMatchObject(
      {
        kind: "failure",
        errors: [
          new CommandUsageError(
            "option '--quiet' takes no value: '--quiet=true'",
          ),
        ],
      },
    );
  });

  test("reports only the misplaced option when the command it precedes takes options of its own", async () => {
    const group = command({ name: "program", subcommands: [createLeaf()] });

    await expect(
      resolve(group, "--bogus", "leaf", "3", "--note", "hi", "--verbose"),
    ).resolves.toMatchObject({
      errors: [
        new CommandUsageError(
          "unknown option '--bogus': a command's option goes after that command",
        ),
      ],
      values: { verbose: true },
    });
  });

  test("reads a short flag's value after an equals sign, one the value starts with kept elsewhere", async () => {
    const root = command({
      name: "program",
      options: [
        option({
          name: "set",
          type: "string",
          short: "s",
        }),
      ],
      action: () => toPromise((_options: { set?: string | undefined }) => {}),
    });

    const read = async (...args: string[]) => {
      const resolution = await resolve(root, ...args);

      return resolution.kind === "invocation" && resolution.parameters[0];
    };

    await expect(read("-s=v")).resolves.toEqual({ set: "v" });

    await expect(read("-sv")).resolves.toEqual({ set: "v" });

    await expect(read("-s", "=v")).resolves.toEqual({ set: "=v" });

    await expect(read("--set==v")).resolves.toEqual({ set: "=v" });
  });

  test("names an unknown option matching a positional argument as positional, with the command's usage line", async () => {
    const group = command({ name: "program", subcommands: [createLeaf()] });

    await expect(
      resolve(group, "leaf", "--count", "3", "--note", "hi"),
    ).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "unknown option '--count': 'count' is a positional argument; usage: program leaf <count> [options]",
        ),
      ],
    });
  });

  test("suggests the closest name of an unknown command, and none too far from it", async () => {
    const group = command({
      name: "program",
      subcommands: [command({ name: "friction", subcommands: [createLeaf()] })],
    });

    await expect(resolve(group, "frction")).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "unknown command 'frction'\n(Did you mean friction?)",
        ),
      ],
    });

    await expect(
      resolve(
        command({
          name: "program",
          subcommands: [command({ name: "map", subcommands: [createLeaf()] })],
        }),
        "mpa",
      ),
    ).resolves.toMatchObject({
      errors: [
        new CommandUsageError("unknown command 'mpa'\n(Did you mean map?)"),
      ],
    });

    await expect(resolve(group, "friction", "ta")).resolves.toMatchObject({
      kind: "failure",
      errors: [new CommandUsageError("unknown command 'ta'")],
    });
  });

  test("applies the run options given after an unknown command, reporting only what they hold wrong besides it", async () => {
    const group = command({ name: "program", subcommands: [createLeaf()] });

    await expect(
      resolve(group, "nope", "3", "--bogus", "--output", "json", "--help"),
    ).resolves.toMatchObject({
      kind: "failure",
      errors: [new CommandUsageError("unknown command 'nope'")],
      values: { output: "json" },
    });

    await expect(
      resolve(group, "nope", "--quiet=true", "--verbose"),
    ).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "option '--quiet' takes no value: '--quiet=true'",
        ),
        new CommandUsageError("unknown command 'nope'"),
      ],
      values: { verbose: true },
    });

    await expect(
      resolve(group, "nope", "--", "--quiet"),
    ).resolves.toMatchObject({
      kind: "failure",
      values: { quiet: undefined },
    });
  });

  test("suggests the closest flag of an unknown option, a loaded one included", async () => {
    await expect(
      resolve(createLeaf(), "3", "--note", "hi", "--loade"),
    ).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "unknown option '--loade'\n(Did you mean --loaded?)",
        ),
      ],
    });
  });

  test("hands a forwarding command every token after its name raw", async () => {
    await expect(
      resolveInvocation(
        program({
          root: command({
            name: "program",
            subcommands: [
              forwardingCommand({
                name: "vitest",
                action: vi.fn<() => void>(),
              }),
            ],
          }),
        }),
        ["--verbose", "vitest", "--quiet", "--next"],
        { output, extensions: defaultExtensions },
      ),
    ).resolves.toMatchObject({
      kind: "invocation",
      path: ["vitest"],
      parameters: [["--quiet", "--next"]],
      values: { verbose: true, quiet: undefined },
    });
  });

  test("binds an option to the command it follows, failing on a group's own before its subcommand", async () => {
    const check = option({
      name: "check",
      type: "boolean",
    });

    const codegen = program({
      root: command({
        name: "codegen",
        options: [check],
        subcommands: [
          command({
            name: "rules",
            options: [check],
            action: vi.fn(),
          }),
        ],
        action: vi.fn(),
      }),
    });

    const resolveCodegen = (...args: string[]) => {
      return resolveInvocation(codegen, args, {
        output,
        extensions: defaultExtensions,
      });
    };

    await expect(resolveCodegen("rules", "--check")).resolves.toMatchObject({
      kind: "invocation",
      path: ["rules"],
      parameters: [{ check: true }],
    });

    await expect(resolveCodegen("--check", "rules")).resolves.toMatchObject({
      kind: "failure",
      path: ["rules"],
      errors: [
        new CommandUsageError(
          "option '--check' applies to 'codegen', which does not run when 'rules' is given: give it after 'rules'",
        ),
      ],
    });
  });

  test("takes a negative number as one argument unless every flag it spans is declared", async () => {
    const leaf = command({
      name: "leaf",
      arguments: [
        argument({
          name: "values",
          variadic: true,
          optional: true,
        }),
      ],
      options: [
        option({
          name: "one",
          type: "boolean",
          short: "1",
        }),
        option({
          name: "two",
          type: "boolean",
          short: "2",
        }),
        option({
          name: "exponent",
          type: "boolean",
          short: "e",
        }),
      ],
      action: vi.fn<() => Promise<() => void>>(),
    });

    await expect(resolve(leaf, "-13", "-1e5")).resolves.toMatchObject({
      kind: "invocation",
      parameters: [
        ["-13", "-1e5"],
        {
          one: undefined,
          two: undefined,
          exponent: undefined,
        },
      ],
    });

    await expect(resolve(leaf, "-12")).resolves.toMatchObject({
      kind: "invocation",
      parameters: [[], { one: true, two: true }],
    });
  });

  test("rejects an option left without its value", async () => {
    const leaf = command({
      name: "leaf",
      options: [option({ name: "text", type: "string" })],
      action: vi.fn(),
    });

    await expect(resolve(leaf, "--text")).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError("option '--text <value>' argument missing"),
      ],
    });
  });

  test("names the ways to give a list option the values following its first", async () => {
    const leaf = command({
      name: "leaf",
      options: [
        option({
          name: "list",
          type: "string",
          separator: ",",
        }),
      ],
      action: vi.fn(),
    });

    await expect(resolve(leaf, "--list", "a", "b")).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "too many arguments. Expected 0 arguments but got 1: b.",
        ),
        new CommandUsageError(
          "'b' follows the value of option '--list <value>', which takes one value per flag: join the values with ','",
        ),
      ],
    });
  });

  test("rejects the option separating invocations", async () => {
    await expect(
      resolve(createLeaf(), "3", "--note", "hi", "--next"),
    ).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "option '--next' separates invocations, which resolve apart",
        ),
      ],
    });
  });

  test("reads each option value of a group once when its first positional names no subcommand", async () => {
    const parse = vi.fn(Number);

    const group = command({
      name: "program",
      arguments: [argument({ name: "file" })],
      options: [
        option({
          name: "depth",
          type: "string",
          parse,
        }),
      ],
      subcommands: [createLeaf()],
      action: vi.fn(),
    });

    await expect(
      resolve(group, "--depth", "1", "file", "--quiet"),
    ).resolves.toMatchObject({
      kind: "invocation",
      path: [],
      parameters: ["file", { depth: 1 }],
      values: { quiet: true },
    });

    expect(parse).toHaveBeenCalledOnce();
  });
});
