import { describe, expect, onTestFinished, test, vi } from "vitest";

import {
  annotation,
  argument,
  command,
  CommandUsageError,
  extension,
  getRunContext,
  option,
  program,
  runProgram,
  type RedirectRequest,
  type SubcommandListing,
} from "@auaust/extendo";
import { defaultExtensions } from "@auaust/extendo/extensions";
import { helpNotes } from "@auaust/extendo/help";
import { captureProgram } from "@auaust/extendo/testing";
import { map } from "@auaust/toolkit/array";
import { toPromise } from "@auaust/toolkit/async";
import { trim } from "@auaust/toolkit/string";
import type { Printer } from "@auaust/extendo/reports";

import { createPrinterOutput } from "#tests/helpers/createPrinterOutput.ts";
import { printRun } from "#tests/helpers/printRun.ts";

const leaf = command({ name: "leaf", action: vi.fn() });

describe("extension", () => {
  test("without them, every run option is unknown and help is a command", async () => {
    const action = vi.fn();

    const root = command({
      name: "cli",
      subcommands: [leaf, command({ name: "help", action })],
    });

    for (const flag of [
      "--help",
      "-h",
      "--version",
      "--next",
      "--silent",
      "--quiet",
      "--verbose",
      "--debug",
      "--output",
      "--timings",
    ]) {
      expect(await printRun(root, [], flag)).toContain(
        `unknown option '${flag}'`,
      );
    }

    await printRun(root, [], "help");

    expect(action).toHaveBeenCalledOnce();
  });

  test("splits, sets and wraps a run through engines loaded only once triggered", async () => {
    const run = vi.fn();
    const wrap = vi.fn();
    const loadSplit = vi.fn();
    const loadSet = vi.fn();

    const extensions = [
      extension({
        name: "steps",
        options: [
          option({ name: "then", type: "boolean" }),
          option({
            name: "tag",
            type: "string",
            multiple: true,
          }),
          option({ name: "loud", type: "boolean" }),
          option({ name: "report", type: "boolean" }),
        ],
        split: {
          option: "then",
          engine() {
            loadSplit();

            return {
              split(args) {
                const at = args.indexOf("--then");

                return [args.slice(0, at), args.slice(at + 1)];
              },
            };
          },
        },
        set: {
          options: ["loud"],
          engine({ setVerbosity }) {
            loadSet();
            setVerbosity("verbose");
          },
        },
        wrap: {
          options: ["report"],
          engine: wrap,
        },
      }),
    ];

    const root = command({
      name: "cli",
      subcommands: [
        command({
          name: "say",
          action() {
            run();
            getRunContext().reporter.info("detail");
          },
        }),
      ],
    });

    expect(await printRun(root, extensions, "say")).not.toContain("detail");
    expect(loadSplit).not.toHaveBeenCalled();
    expect(loadSet).not.toHaveBeenCalled();
    expect(wrap).not.toHaveBeenCalled();

    const chained = [
      "say",
      "--tag",
      "a",
      "--then",
      "say",
      "--loud",
      "--report",
      "--tag",
    ];

    expect(await printRun(root, extensions, ...chained, "a")).toContain(
      "detail",
    );

    expect(run).toHaveBeenCalledTimes(3);
    expect(wrap).toHaveBeenCalledOnce();
    expect(wrap.mock.calls[0]?.[0]).toMatchObject({ failed: false });

    expect(await printRun(root, extensions, ...chained, "b")).toContain(
      "invocation 2: option '--tag <value>' argument 'b' disagrees with 'a' given earlier in the run",
    );

    expect(run).toHaveBeenCalledTimes(3);
    expect(wrap.mock.calls[1]?.[0]).toMatchObject({ failed: true });
  });

  test("gathers a repeatable option's values along the command path, a list given again agreeing", async () => {
    const read = vi.fn();

    const extensions = [
      extension({
        name: "labels",
        options: [
          option({
            name: "tag",
            type: "string",
            multiple: true,
          }),
          option({
            name: "only",
            type: "string",
            separator: ",",
          }),
        ],
      }),
    ];

    const root = command({
      name: "cli",
      subcommands: [
        command({
          name: "say",
          arguments: [argument({ name: "text", optional: true })],
          action() {
            read(getRunContext().run.program?.values);
          },
        }),
      ],
    });

    const args = ["--tag", "a", "--only=x,y", "say", "--tag", "b", "--tag=c"];

    await printRun(root, extensions, ...args, "--only=x,y");

    expect(read).toHaveBeenCalledExactlyOnceWith({
      tag: ["a", "b", "c"],
      only: ["x", "y"],
    });

    expect(await printRun(root, extensions, ...args, "--only=z")).toContain(
      "argument 'z' disagrees with 'x,y' given earlier in the run",
    );
  });

  test.for([
    {
      failure: "throws",
      engine() {
        throw new Error("no summary");
      },
    },
    {
      failure: "fails to load",
      engine: () => Promise.reject(new Error("no summary")),
    },
  ])(
    "fails the run, its output finished, when a wrap engine $failure",
    async ({ engine }) => {
      const print = vi.fn<Printer["print"]>();
      const finish = vi.fn();

      onTestFinished(() => {
        process.exitCode = undefined;
      });

      await runProgram(
        program({
          root: command({
            name: "cli",
            describe: () => "the command failed",
            action: vi.fn(),
          }),
        }),
        {
          argv: ["node", "cli", "--report"],
          output: createPrinterOutput({ print, finish }),
          extensions: [
            extension({
              name: "summary",
              options: option({ name: "report", type: "boolean" }),
              wrap: { options: ["report"], engine },
            }),
          ],
        },
      );

      expect(print).toHaveBeenCalledWith(
        expect.objectContaining({
          text: expect.stringContaining("no summary"),
        }),
        "error",
      );

      expect(process.exitCode).toBe(1);
      expect(finish).toHaveBeenCalledOnce();
    },
  );

  test("fails naming the extension acting on an option it does not declare", async () => {
    const engine = vi.fn();

    for (const point of [
      {
        split: {
          option: "absent",
          engine: {
            default: { split: vi.fn() },
          },
        },
      },
      {
        set: { options: ["absent"], engine },
      },
      {
        set: {
          options: [],
          debugOption: "absent",
          engine,
        },
      },
      {
        takeOver: { options: ["absent"], engine },
      },
      {
        wrap: { options: ["absent"], engine },
      },
    ]) {
      expect(
        await printRun(leaf, [extension({ name: "tint", ...point })]),
      ).toContain(
        "The tint extension acts on the --absent option, which it does not declare",
      );
    }
  });

  test("fails naming the extension whose engine loads no function", async () => {
    const tint = extension({
      name: "tint",
      options: option({ name: "tint", type: "boolean" }),
      wrap: {
        options: ["tint"],
        engine: (): Promise<{ default(): void }> => {
          return toPromise(JSON.parse('{ "default": 1 }'));
        },
      },
    });

    expect(await printRun(leaf, [tint], "--tint")).toContain(
      "An engine of the tint extension loads neither a function",
    );
  });

  test("runs a command annotated for an absent extension", async () => {
    const action = vi.fn();

    const root = command({
      name: "cli",
      annotations: [
        helpNotes({ consider: "Never." }),
        {
          extension: "absent",
          data: { any: 1 },
        },
      ],
      action,
    });

    await printRun(root, []);

    expect(action).toHaveBeenCalledOnce();
  });

  test("leaves its engine unloaded when the option taking over gets an invalid value", async () => {
    const engine = vi.fn();

    const {
      exitCode,
      output,
    } = await captureProgram(program({ root: leaf }), ["--show", "c"], {
      extensions: [
        extension({
          name: "show",
          options: [
            option({
              name: "show",
              type: "string",
              choices: ["a", "b"],
            }),
          ],
          takeOver: { options: ["show"], engine },
        }),
      ],
    });

    expect(trim(output)).toBe(
      "option '--show <value>' argument 'c' is invalid. Allowed choices are a, b.",
    );

    expect(exitCode).toBe(1);
    expect(engine).not.toHaveBeenCalled();
  });

  test("replaces help through public names, its annotations typed", async () => {
    const notes = annotation<{ readonly example: string }>("examples");

    const examples = extension({
      name: "examples",
      options: option({
        name: "help",
        type: "string",
        placeholder: "style",
        choices: ["short", "long"],
      }),
      commands: command({
        name: "help",
        arguments: [argument({ name: "name" })],
        async action(name) {
          const { reporter, run } = getRunContext();

          if (run.program?.root.kind === "parsing") {
            throw await run.program.reject(run.program.root, name, {
              path: [run.program.root.name],
            });
          }

          reporter.log("no group");
        },
      }),
      takeOver: {
        options: ["help"],
        answersFailure: ({ unnamed }) => unnamed,
        async engine({ path, commands }) {
          const { reporter, run } = getRunContext();
          const reached = commands.at(-1);

          if (run.program === undefined || reached?.kind !== "parsing") {
            throw new CommandUsageError("no help");
          }

          const listing: SubcommandListing = await run.program.list(reached, [
            run.program.root.name,
            ...path,
          ]);

          reporter.log(
            [
              String(run.program.values.help),
              ...map(listing.commands, (each) => {
                return `${each.name}: ${notes.read(each).example ?? "none"}`;
              }),
            ].join("; "),
          );
        },
      },
    });

    const root = command({
      name: "cli",
      subcommands: [
        command({
          name: "leaf",
          annotations: [notes.write({ example: "cli leaf" })],
          action: vi.fn(),
        }),
      ],
    });

    expect(await printRun(root, [examples], "--help", "short")).toBe(
      "short; leaf: cli leaf; help: none\n",
    );

    expect(await printRun(root, [examples])).toBe(
      "undefined; leaf: cli leaf; help: none\nno command given\n",
    );

    expect(await printRun(root, [examples], "help", "laef")).toContain(
      "unknown command 'laef'",
    );
  });

  describe("redirect", () => {
    function createRedirect(redirected: readonly string[] | undefined) {
      const redirect = vi.fn((_request: RedirectRequest) => redirected);

      return {
        redirect,
        extension: extension({
          name: "redirect",
          redirect: {
            engine: () => {
              return { answers: () => true, redirect };
            },
          },
        }),
      };
    }

    const action = vi.fn();

    const root = command({
      name: "cli",
      subcommands: [
        command({
          name: "group",
          subcommands: [
            command({ name: "leaf", action }),
            command({
              name: "broken",
              describe: () => "described",
              action() {
                throw new Error("raw");
              },
            }),
          ],
        }),
      ],
    });

    async function runRedirected(
      redirected: readonly string[] | undefined,
      ...args: string[]
    ) {
      action.mockClear();

      const { redirect, extension: redirecting } = createRedirect(redirected);

      const run = await captureProgram(program({ root }), args, {
        extensions: [...defaultExtensions, redirecting],
      });

      return { ...run, redirect };
    }

    test("runs the arguments answered in place of those naming no command", async () => {
      const { redirect, exitCode, failure } = await runRedirected(
        ["group", "leaf"],
        "--output=json",
        "group",
        "--verbose",
      );

      const [request] = redirect.mock.calls[0] ?? [];

      expect(request).toMatchObject({
        path: ["group"],
        args: ["--output=json", "group", "--verbose"],
        options: ["--output", "json", "--verbose"],
        scenario: "json",
      });

      expect(action).toHaveBeenCalledOnce();
      expect(failure).toBeUndefined();
      expect(exitCode).toBe(0);
    });

    test("succeeds with nothing run once answered no arguments", async () => {
      const { exitCode, output } = await runRedirected(undefined, "group");

      expect({ exitCode, output }).toEqual({ exitCode: 0, output: "" });
      expect(action).not.toHaveBeenCalled();
    });

    test("fails as the arguments answered do, asking once", async () => {
      const described = await runRedirected(["group", "broken"]);

      const unnamed = await runRedirected(["group"]);

      expect(described.output).toContain("described");
      expect(described.exitCode).toBe(1);
      expect(unnamed.output).toContain("no command given");
      expect(unnamed.redirect).toHaveBeenCalledOnce();
    });

    test("leaves alone a run failing otherwise", async () => {
      const {
        redirect,
        output,
      } = await runRedirected(["group", "leaf"], "nope");

      const both = await runRedirected(["group", "leaf"], "group", "--nope");

      expect(output).toContain("nope");
      expect(both.output).toContain("--nope");
      expect(redirect).not.toHaveBeenCalled();
      expect(both.redirect).not.toHaveBeenCalled();
    });
  });
});
