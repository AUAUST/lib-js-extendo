import { describe, expect, test, vi } from "vitest";

import {
  argument,
  command,
  commandMount,
  extension,
  forwardingCommand,
  getRunContext,
  option,
  program,
  runProgram,
  type CommandDeclaration,
  type CommandPath,
} from "@auaust/extendo";
import { chain, chainNotes } from "@auaust/extendo/chain";
import { captureProgram } from "@auaust/extendo/testing";
import { noop } from "@auaust/toolkit";
import { join } from "@auaust/toolkit/array";
import { toPromise } from "@auaust/toolkit/async";

import { createPrinterOutput } from "#tests/helpers/createPrinterOutput.ts";
import { runLine } from "#tests/helpers/runLine.ts";

describe("chaining", () => {
  function createChainProgram(action: (note: string) => unknown) {
    const load = vi.fn(() => toPromise(action));
    const event = vi.fn(() => toPromise(() => {}));

    const declared = program({
      root: command({
        name: "program",
        subcommands: [
          command({
            name: "add",
            options: [
              option({
                name: "text",
                type: "string",
                required: true,
              }),
            ],
            action: load,
            parse({ text = "" }, _invocation) {
              return [text];
            },
          }),
          command({
            name: "hook",
            annotations: [chainNotes({ chainable: false })],
            subcommands: [command({ name: "event", action: event })],
          }),
          command({
            name: "fail",
            action() {
              return toPromise(() => {
                process.exitCode = 2;
              });
            },
          }),
        ],
      }),
    });

    return {
      declared,
      load,
      event,
    };
  }

  test("runs each invocation in its own run context, stopping at the first throwing", async () => {
    const contexts = new Set<unknown>();

    const action = vi.fn((note: string) => {
      contexts.add(getRunContext());

      if (note === "b") {
        throw new Error("second failed");
      }
    });

    const { declared } = createChainProgram(action);

    const { output, exitCode } = await runLine(
      declared,
      "add --text a --next add --text b --next add --text c",
    );

    expect(action.mock.calls).toEqual([["a"], ["b"]]);
    expect(contexts.size).toBe(2);

    expect(output).toMatch(
      /^invocation 2 failed; invocation 3 did not run\nsecond failed\n/u,
    );

    expect(exitCode).toBe(1);
  });

  test("closes with a completion line counting the invocations", async () => {
    const { declared } = createChainProgram((note: string) => {
      getRunContext().reporter.complete(note);
    });

    const {
      reports,
    } = await runLine(declared, "add --text a --next add --text b");

    expect(reports).toMatchObject([
      {
        entry: { kind: "completion", text: "a" },
      },
      {
        entry: { kind: "completion", text: "b" },
      },
      {
        entry: { kind: "completion", text: "2 invocations completed" },
      },
    ]);
  });

  test("ends an invocation's progress before the next one runs", async () => {
    const statuses: (string | undefined)[] = [];

    const output = createPrinterOutput({
      print: noop,
      status(progress) {
        statuses.push(progress === null ? undefined : String(progress.text));
      },
    });

    const { declared } = createChainProgram((note: string) => {
      if (note === "a") {
        getRunContext().reporter.progress?.("Uploading");
      } else {
        statuses.push(note);
      }
    });

    await runProgram(declared, {
      argv: [
        "node",
        "program",
        "add",
        "--text",
        "a",
        "--next",
        "add",
        "--text",
        "b",
      ],
      output,
    });

    expect(statuses.slice(0, 3)).toEqual(["Uploading", undefined, "b"]);
  });

  test("stops at an invocation leaving a failing exit code", async () => {
    const action = vi.fn();

    const { declared } = createChainProgram(action);

    const {
      output,
      exitCode,
    } = await runLine(declared, "fail --next add --text a --next add --text b");

    expect(action).not.toHaveBeenCalled();

    expect(output).toBe(
      "invocation 1 failed; invocations 2 to 3 did not run\n",
    );

    expect(exitCode).toBe(2);
  });

  test("stops silently at the invocation its run aborts in", async () => {
    const controller = new AbortController();

    const action = vi.fn(() => {
      controller.abort();
    });

    const { declared } = createChainProgram(action);

    const { output, exitCode } = await captureProgram(
      declared,
      ["add", "--text", "a", "--next", "add", "--text", "b"],
      { signal: controller.signal },
    );

    expect(action).toHaveBeenCalledTimes(1);
    expect(output).toBe("");
    expect(exitCode).toBe(130);
  });

  test("runs nothing when a later invocation fails, naming it", async () => {
    const { declared, load } = createChainProgram(vi.fn());

    const {
      output,
      exitCode,
    } = await runLine(declared, "add --text a --next add --nope");

    expect(output).toBe(
      "invocation 2: unknown option '--nope'\ninvocation 2: required option '--text <value>' not specified\n",
    );

    expect(load).not.toHaveBeenCalled();
    expect(exitCode).toBe(1);
  });

  test("applies a command's option to its own invocation alone", async () => {
    const action = vi.fn<(options: { yes?: boolean | undefined }) => void>();

    const declared = program({
      root: command({
        name: "program",
        subcommands: [
          command({
            name: "push",
            options: [option({ name: "yes", type: "boolean" })],
            action: () => toPromise(action),
          }),
        ],
      }),
    });

    await runLine(declared, "push --next push --yes --next push");

    expect(action.mock.calls).toEqual([
      [{ yes: undefined }],
      [{ yes: true }],
      [{ yes: undefined }],
    ]);
  });

  test("takes --next as an option's value only when written inline", async () => {
    const action = vi.fn<(note: string) => void>();

    const { declared } = createChainProgram(action);

    await runLine(declared, "add --text=--next --next add --text b");

    expect(action.mock.calls).toEqual([["--next"], ["b"]]);
  });

  test("rejects an invocation naming no command path or an unchainable one", async () => {
    const { declared, load, event } = createChainProgram(vi.fn());

    const { output } = await runLine(
      declared,
      "add --text a --next --text b --next hook event --next --help",
    );

    expect(output).toContain("invocation 4: help cannot be chained");

    expect(output).toContain("invocation 2: unknown option '--text'");

    expect(output).toContain(
      "invocation 3: command 'program hook event' cannot be chained",
    );

    expect(load).not.toHaveBeenCalled();
    expect(event).not.toHaveBeenCalled();
  });

  test.each([
    [
      "quiet",
      "strict --exact --next strict --quiet",
      "invocation 1: option '--exact' cannot be used with option '--quiet'\n",
    ],
    [
      "quiet",
      "strict --quiet --next strict --exact",
      "invocation 2: option '--exact' cannot be used with option '--quiet'\n",
    ],
    [
      "next",
      "strict --next strict --exact",
      "invocation 2: option '--exact' cannot be used with option '--next'\n",
    ],
  ])(
    "rejects a command's option conflicting with the run's --%s (%s)",
    async (name, line, message) => {
      const action = vi.fn();

      const declared = program({
        root: command({
          name: "program",
          subcommands: [
            command({
              name: "strict",
              options: [
                option({
                  name: "exact",
                  type: "boolean",
                  conflicts: [name],
                }),
              ],
              action: () => toPromise(action),
            }),
          ],
        }),
      });

      const { output, exitCode } = await runLine(declared, line);

      expect(output).toBe(message);
      expect(exitCode).toBe(1);
      expect(action).not.toHaveBeenCalled();
    },
  );

  test("rejects an extension's option conflicting with --next", async () => {
    const action = vi.fn();

    const { exitCode, output } = await captureProgram(
      program({
        root: command({
          name: "program",
          subcommands: [
            command({
              name: "a",
              action: () => {
                return toPromise(action);
              },
            }),
          ],
        }),
      }),
      ["a", "--alone", "--next", "a"],
      {
        extensions: [
          chain,
          extension({
            name: "alone",
            options: [
              option({
                name: "alone",
                type: "boolean",
                conflicts: ["next"],
              }),
            ],
          }),
        ],
      },
    );

    expect(output).toContain(
      "invocation 1: option '--alone' cannot be used with option '--next'",
    );

    expect(exitCode).toBe(1);
    expect(action).not.toHaveBeenCalled();
  });

  test("rejects a command declaring --next", async () => {
    const declared = program({
      root: command({
        name: "program",
        options: [option({ name: "next", type: "boolean" })],
        action: () => toPromise(() => {}),
      }),
    });

    const onError = vi.fn();

    await captureProgram(declared, [], { onError });

    expect(onError).toHaveBeenCalledWith(
      new TypeError(
        "The program command and the chain extension both declare the --next option",
      ),
      {
        args: [],
        path: undefined,
        reporter: expect.any(Object),
        report: expect.any(Function),
      },
    );
  });

  describe("with a forwarding command", () => {
    const forwarded = ["a", "--next", "leaf", "--", "--next", "--quiet"];

    function createForwarding(name: string) {
      const action = vi.fn<(args: readonly string[]) => void>();

      return {
        action,
        declared: forwardingCommand({
          name,
          action: () => toPromise(action),
        }),
      };
    }

    test("passes --next as given to a root", async () => {
      const { action, declared } = createForwarding("program");

      const root = program({ root: declared });

      await captureProgram(root, forwarded);

      await captureProgram(root, ["--next"]);

      expect(action.mock.calls).toEqual([[forwarded], [["--next"]]]);
    });

    test("passes --next as given to a nested one, loading no command it names", async () => {
      const { action, declared } = createForwarding("browser");
      const load = vi.fn(() => command({ name: "leaf", action: noop }));

      await captureProgram(
        program({
          root: command({
            name: "program",
            subcommands: [
              command({ name: "tools", subcommands: [declared] }),
              commandMount({
                name: "leaf",
                origin: "leaf.ts",
                load,
              }),
            ],
          }),
        }),
        ["--quiet", "tools", "browser", ...forwarded],
      );

      expect(action.mock.calls).toEqual([[forwarded]]);
      expect(load).not.toHaveBeenCalled();
    });

    test("reports a misplaced option without naming an invocation", async () => {
      const { action, declared } = createForwarding("browser");

      const { output } = await captureProgram(
        program({
          root: command({
            name: "program",
            options: [option({ name: "yes", type: "boolean" })],
            subcommands: [declared],
          }),
        }),
        ["--yes", "browser", ...forwarded],
      );

      expect(output).toMatch(/^option '--yes' applies to 'program'/u);
      expect(output).not.toContain("invocation");
      expect(action).not.toHaveBeenCalled();
    });

    test("refuses it after --next", async () => {
      const { action, declared } = createForwarding("browser");

      const { output } = await runLine(
        program({
          root: command({
            name: "program",
            subcommands: [command({ name: "p", action: noop }), declared],
          }),
        }),
        "p --next browser x",
      );

      expect(output).toBe(
        "invocation 2: command 'program browser' cannot be chained\n",
      );

      expect(action).not.toHaveBeenCalled();
    });
  });

  function createLeafProgram(leaf: CommandDeclaration) {
    return program({
      root: command({ name: "program", subcommands: [leaf] }),
    });
  }

  function declareChain(action: (words: string, note: string) => void) {
    return command({
      name: "leaf",
      arguments: [argument({ name: "words", variadic: true })],
      options: [
        option({
          name: "note",
          type: "string",
          required: true,
        }),
      ],
      action: () => toPromise(action),
      parse(words, { note }, _invocation) {
        return [join(words, " "), note];
      },
    });
  }

  test("keeps --next after -- in the last invocation", async () => {
    const action = vi.fn();

    await runLine(
      createLeafProgram(declareChain(action)),
      "leaf a --note x --next leaf b --note y -- --next",
    );

    expect(action.mock.calls).toEqual([
      ["a", "x"],
      ["b --next", "y"],
    ]);
  });

  test("runs every invocation, each argument split", async () => {
    const action = vi.fn<(ids: string[], path: CommandPath) => void>();

    await runLine(
      createLeafProgram(
        command({
          name: "leaf",
          arguments: [
            argument({
              name: "ids",
              variadic: true,
              separator: ",",
            }),
          ],
          action: () => toPromise(action),
          parse(ids, { path }) {
            return [ids, path];
          },
        }),
      ),
      "leaf a,b c --next leaf d",
    );

    expect(action.mock.calls).toEqual([
      [["a", "b", "c"], ["leaf"]],
      [["d"], ["leaf"]],
    ]);
  });
});
