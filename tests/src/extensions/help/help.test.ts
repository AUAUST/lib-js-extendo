import { stripVTControlCharacters } from "node:util";

import { describe, expect, test, vi } from "vitest";

import {
  argument,
  command,
  commandMount,
  forwardingCommand,
  option,
  program,
  runProgram,
  type CommandPath,
  type ExtensionDeclaration,
  type ProgramDeclaration,
} from "@auaust/extendo";
import { chainNotes } from "@auaust/extendo/chain";
import { defaultExtensions } from "@auaust/extendo/extensions";
import { helpNotes } from "@auaust/extendo/help";
import { captureProgram } from "@auaust/extendo/testing";
import { at, filter } from "@auaust/toolkit/array";
import { toPromise } from "@auaust/toolkit/async";
import { keys } from "@auaust/toolkit/object";
import { split } from "@auaust/toolkit/string";

import { captureStreams } from "#tests/helpers/captureStreams.ts";
import { createFailingProgram } from "#tests/helpers/createFailingProgram.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

function createLogs(load: () => Promise<() => void>) {
  const add = command({
    name: "add",
    options: [
      option({
        name: "keywords",
        type: "string",
        placeholder: "terms",
      }),
      (path: CommandPath) => {
        return [
          option({
            name: at(path, -2) === "friction" ? "tried" : "need",
            type: "string",
            placeholder: "text",
            required: true,
          }),
        ];
      },
    ],
    action: load,
  });

  const tap = command({
    name: "tap",
    aliases: ["t"],
    action: load,
  });

  return command({
    name: "records",
    subcommands: [
      command({ name: "friction", subcommands: [add, tap] }),
      command({ name: "missing", subcommands: [add, tap] }),
      command({ name: "pending", subcommands: [add] }),
    ],
  });
}

async function printHelp(
  declared: ProgramDeclaration,
  args: readonly string[],
  extensions: readonly ExtensionDeclaration[] = defaultExtensions,
): Promise<string> {
  const { output, exitCode } = await captureProgram(declared, args, {
    extensions,
  });

  expect(exitCode).toBe(0);

  return output;
}

async function printScenarioHelp(
  declared: ProgramDeclaration,
  scenario: "human" | "json",
  ...args: string[]
): Promise<string> {
  const { stdout } = captureStreams();

  await runProgram(declared, {
    argv: ["node", declared.root.name, ...args, "--output", scenario],
  });

  return stdout();
}

async function printHumanHelp(
  declared: ProgramDeclaration,
  ...args: string[]
): Promise<string> {
  stubTerminal(60);

  return stripVTControlCharacters(
    await printScenarioHelp(declared, "human", ...args),
  );
}

describe("help", () => {
  test("lists each declaration once with every path mounting it, sibling groups folded and loaded options under their paths, loading no action", async () => {
    const load = vi.fn<() => Promise<() => void>>();

    const help = await printHelp(program({ root: createLogs(load) }), ["help"]);

    expect(help).toContain("{friction,missing,pending} <command>");
    expect(help).toContain("{friction,missing} tap (aliases: t)");

    expect(help).toMatch(
      /^\{friction,missing,pending\} add \[options\]\n {2}--keywords <terms>\n {2}friction add: *\n {4}--tried <text> +\(required\)\n {2}\{missing,pending\} add: *\n {4}--need <text> +\(required\)$/mu,
    );

    expect(help).toContain(
      "--output <scenario>  print for the output scenario <scenario> instead of the detected one (choices: agent, human, json)",
    );

    expect(help).toMatch(/^help \[path\.\.\.\]/mu);
    expect(load).not.toHaveBeenCalled();
  });

  test("renders the help of a path as its --help does, through aliases", async () => {
    const declared = program({ root: createLogs(vi.fn()) });

    const help = await printHelp(declared, ["help", "friction", "t"]);

    expect(help).toBe(await printHelp(declared, ["friction", "tap", "--help"]));
    expect(help).toMatch(/^friction tap \(aliases: t\)$/mu);
    expect(help).not.toContain("add");
  });

  test("prints a person a tree per command, its arguments and options as fields and its run options folded", async () => {
    const help = await printHumanHelp(
      program({ root: createLogs(vi.fn()) }),
      "friction",
      "add",
      "--help",
    );

    expect(help).toBe(
      [
        "",
        "  friction add ",
        "  │",
        "  │ records friction add [options]",
        "  │",
        "  ├ options ",
        "  │   --keywords terms",
        "  │   --tried text      required",
        "  │",
        "  └ run options ",
        "      --silent --quiet --verbose --debug --output --timings",
        "      --plumbing --help --next",
        "      apply to the whole run; full contract: records --help",
        "",
        "",
      ].join("\n"),
    );
  });

  test("lists the run options in full with the usage legend at the program's root", async () => {
    const help = await printHumanHelp(
      program({ root: createLogs(vi.fn()) }),
      "--help",
    );

    expect(help).toMatch(
      /^ {2}records \n {2}│\n {2}│ records <command>\n {2}│\n {2}├ commands \n {2}│ {3}friction, missing, pending, help\n {2}│\n {2}└ run options \n {6}--silent +print nothing/mu,
    );

    expect(help).toMatch(
      /^ {6}Usage: records \[run options\] <command path>(?:\n {6}| )\[arguments\]/mu,
    );
  });

  test("prints one JSON value for machines, its keys in a stable order", async () => {
    const root = command({
      name: "tools",
      description: "Tools.",
      options: [option({ name: "fast", type: "boolean" })],
      action: vi.fn(),
    });

    const help = JSON.parse(
      await printScenarioHelp(program({ root }), "json", "--help"),
    );

    expect(keys(help)).toEqual(["program", "runOptions", "listings"]);

    expect(keys(help.runOptions[0])).toEqual([
      "flags",
      "required",
      "multiple",
      "conflicts",
      "description",
    ]);

    expect(help.listings.map(keys)).toEqual([
      [
        "chainable",
        "paths",
        "kind",
        "usage",
        "remarks",
        "plumbing",
        "description",
        "aliases",
        "arguments",
        "options",
        "subcommands",
        "mounts",
      ],
    ]);
  });

  test("leaves plumbing out unless --plumbing asks for it, and lists it under its own path", async () => {
    const declared = program({
      root: command({
        name: "tools",
        subcommands: [
          command({ name: "build", action: vi.fn() }),
          command({
            name: "hook",
            description: "Run the hooks.",
            annotations: [
              chainNotes({ chainable: false }),
              helpNotes({ plumbing: true }),
            ],
            subcommands: [command({ name: "stop", action: vi.fn() })],
          }),
        ],
      }),
    });

    expect(await printHelp(declared, ["--help"])).not.toContain("hook");

    const all = await printHelp(declared, ["--help", "--plumbing"]);

    expect(all).toMatch(
      /^hook <command> {2}Run the hooks\. {2}\(never chains, nor does any command below it\)$/mu,
    );

    expect(await printHelp(declared, ["hook", "stop", "--help"])).toMatch(
      /^hook stop$/mu,
    );
  });

  test("leaves it to chaining to state that a forwarding command never chains", async () => {
    const forwarding = program({
      root: command({
        name: "tools",
        subcommands: [
          forwardingCommand({ name: "lint", action: vi.fn<() => void>() }),
        ],
      }),
    });

    const withoutChain = filter(defaultExtensions, ({ name }) => {
      return name !== "chain";
    });

    await expect(printHelp(forwarding, ["--help"])).resolves.toMatch(
      /^lint .*takes no run options\) {2}\(never chains, receiving --next as given\)$/mu,
    );

    await expect(
      printHelp(forwarding, ["--help"], withoutChain),
    ).resolves.not.toContain("chain");
  });

  test("states when to consider a command", async () => {
    const declared = program({
      root: command({
        name: "tools",
        subcommands: [
          command({
            name: "build",
            annotations: [helpNotes({ consider: "Before releasing." })],
            action: vi.fn(),
          }),
        ],
      }),
    });

    expect(await printHelp(declared, ["build", "--help"])).toMatch(
      /^build\n {2}consider +Before releasing\.$/mu,
    );
  });

  test("keeps the lines, blank lines and lists of notes, on a command that forwards too", async () => {
    const after = [
      "Reads the notes.",
      "",
      "- first",
      "  - nested, holding enough words to wrap at sixty columns",
      "- last",
    ].join("\n");

    const annotations = [
      helpNotes({ consider: "Before releasing.\nNever after.", after }),
    ];

    const declared = program({
      root: command({
        name: "tools",
        subcommands: [
          command({
            name: "build",
            annotations,
            action: vi.fn(),
          }),
          forwardingCommand({
            name: "pass",
            annotations,
            action: () => {
              return toPromise(vi.fn<() => void>());
            },
          }),
        ],
      }),
    });

    const lines = [
      "  consider  Before releasing.",
      "            Never after.",
      "            Reads the notes.",
      "",
      "            - first",
      "              - nested, holding enough words to wrap at sixty columns",
      "            - last",
    ].join("\n");

    const help = await printHelp(declared, ["--help"]);

    expect(help).toContain(`\nbuild\n${lines}\n`);
    expect(help).toMatch(/^pass .*\n {2}consider/mu);
    expect(split(help, lines)).toHaveLength(3);

    const human = await printHumanHelp(declared, "build", "--help");

    expect(human.replaceAll(/ +$/gmu, "")).toContain(
      [
        "  │ consider: Before releasing.",
        "  │ Never after.",
        "  │ Reads the notes.",
        "  │",
        "  │ - first",
        "  │   - nested, holding enough words to wrap at sixty",
        "  │   columns",
        "  │ - last",
      ].join("\n"),
    );
  });

  test("states a conflict once on both options, whichever declares it, run options included", async () => {
    const declared = program({
      root: command({
        name: "tools",
        options: [
          option({
            name: "one",
            type: "boolean",
            conflicts: ["two", "quiet"],
          }),
          option({ name: "two", type: "boolean" }),
          option({
            name: "three",
            type: "boolean",
            conflicts: ["four"],
          }),
          option({
            name: "four",
            type: "boolean",
            conflicts: ["three"],
          }),
        ],
        action: vi.fn(),
      }),
    });

    const help = await printHelp(declared, ["--help"]);

    expect(help).toMatch(/^ {2}--one +\(conflicts: --two, --quiet\)$/mu);
    expect(help).toMatch(/^ {2}--two +\(conflicts: --one\)$/mu);
    expect(help).toMatch(/^ {2}--three +\(conflicts: --four\)$/mu);
    expect(help).toMatch(/^ {2}--four +\(conflicts: --three\)$/mu);
    expect(help).toMatch(/^ {2}--quiet .*--debug, --one\)$/mu);

    const {
      listings,
    } = JSON.parse(await printScenarioHelp(declared, "json", "--help"));

    expect(listings[0].options[1].conflicts).toEqual(["--one"]);
  });

  test("states the separator of an argument and an option", async () => {
    const declared = program({
      root: command({
        name: "tools",
        arguments: [
          argument({
            name: "ids",
            variadic: true,
            separator: ",",
          }),
        ],
        options: [
          option({
            name: "keywords",
            type: "string",
            multiple: true,
            separator: ",",
          }),
        ],
        action: vi.fn(),
      }),
    });

    const help = await printHelp(declared, ["--help"]);

    expect(help).toMatch(/^ {2}<ids\.\.\.> +\(separated by ","\)$/mu);

    expect(help).toMatch(
      /^ {2}--keywords <value> +\(repeatable; separated by ","\)$/mu,
    );
  });

  test("states a boolean option repeatable, its value staying true", async () => {
    const action = vi.fn();

    const declared = program({
      root: command({
        name: "tools",
        options: [
          option({
            name: "again",
            type: "boolean",
            multiple: true,
          }),
        ],
        action,
      }),
    });

    const help = await printHelp(declared, ["--help"]);

    expect(help).toMatch(/^ {2}--again +\(repeatable\)$/mu);
    expect(help).toMatch(/^ {2}--next .*\(repeatable\)$/mu);

    await captureProgram(declared, ["--again", "--again"]);

    expect(action).toHaveBeenCalledWith({ again: true });

    option({
      name: "again",
      type: "boolean",
      // @ts-expect-error a boolean option splits no value
      separator: ",",
    });
  });

  test("lists a command whose options layer fails, apart from its error", async () => {
    const root = command({
      name: "program",
      subcommands: [
        command({
          name: "x",
          options: [
            option({ name: "kept", type: "boolean" }),
            () => {
              return Promise.reject(new Error("unreadable"));
            },
          ],
          action: vi.fn(),
        }),
      ],
    });

    const { reports } = await captureProgram(program({ root }), ["--help"]);

    expect(reports).toMatchObject([
      {
        kind: "log",
        text: expect.stringMatching(/^x \[options\]\n {2}--kept$/mu),
      },
      {
        kind: "warn",
        text: "The options of 'program x' failed to load\nCaused by: unreadable",
      },
    ]);
  });

  test("lists the other commands, then a mount its check rules out and one failing to load, each with its reason", async () => {
    const root = command({
      name: "cli",
      subcommands: [
        commandMount({
          name: "broken",
          origin: "broken.ts",
          load: () => Promise.reject(new Error("unreadable")),
        }),
        commandMount({
          name: "off",
          origin: "off.ts",
          check: () => toPromise("switched off"),
          load: () => Promise.reject(new Error("never loaded")),
        }),
        command({ name: "leaf", action: vi.fn() }),
      ],
    });

    const {
      reports,
    } = await captureProgram(program({ root }), ["--help", "--verbose"]);

    expect(reports).toMatchObject([
      {
        kind: "log",
        text: expect.stringMatching(/^leaf$/mu),
      },
      {
        kind: "info",
        text: expect.stringMatching(
          /^Unavailable commands\n {2}off {2}switched off$/u,
        ),
      },
      {
        kind: "warn",
        text: "The 'broken' command of 'cli' failed to load from broken.ts\nCaused by: unreadable",
      },
    ]);
  });

  test("answers for a mounted program's command, on its option and command", async () => {
    const mounted = program({
      root: command({
        name: "tool",
        subcommands: [command({ name: "leaf", action: vi.fn() })],
      }),
    });

    const root = command({
      name: "cli",
      subcommands: [
        commandMount({
          name: "tool",
          origin: "tool.ts",
          load: () => toPromise(mounted.root),
        }),
      ],
    });

    const declared = program({ root });

    const help = await printHelp(declared, ["tool", "leaf", "--help"]);

    expect(help).toContain("Usage: cli ");
    expect(help).toContain("tool leaf");
    expect(await printHelp(declared, ["help", "tool", "leaf"])).toBe(help);
  });

  test("prints a group's help as an error when no command is named", async () => {
    const {
      reports,
      output,
      exitCode,
    } = await captureProgram(createFailingProgram());

    expect(reports[0]).toMatchObject({ kind: "error" });
    expect(output).toContain("failing");
    expect(output).toContain("no command given");
    expect(exitCode).toBe(1);
  });
});
