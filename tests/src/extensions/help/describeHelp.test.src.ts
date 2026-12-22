import { stripVTControlCharacters } from "node:util";

import { describe, expect, onTestFinished, test, vi } from "vitest";

import {
  argument,
  command,
  CommandUsageError,
  forwardingCommand,
  option,
  program,
  resolveInvocation,
  type CommandDeclaration,
  type CommandPath,
  type ExtensionDeclaration,
  type ProgramDeclaration,
} from "#core";
import { createProgramInspector } from "#core/factories/createProgramInspector.ts";
import { composeProgram } from "#core/operations/composeProgram.ts";
import { readCommandMemory } from "#core/operations/readCommandMemory.ts";
import { chainNotes, defaultExtensions, helpNotes } from "#extensions";
import { describeHelp } from "#extensions/help/operations/describeHelp.ts";
import { findHelpTarget } from "#extensions/help/operations/findHelpTarget.ts";
import { helpEntry } from "#extensions/help/utils/helpEntry.ts";
import { renderDenseEntry } from "#reports";
import { createRichPrinter } from "#reports/adapters/createRichPrinter.ts";
import { captureAction } from "#testing";

const output = { scenarios: ["agent", "json"] };

const settings = { output, extensions: defaultExtensions };

async function inspect(
  declared: ProgramDeclaration,
  values: Readonly<Record<string, unknown>> = {},
  extensions: readonly ExtensionDeclaration[] = defaultExtensions,
) {
  const memory = readCommandMemory();

  return createProgramInspector(
    await composeProgram(declared, { output, extensions }, memory),
    {
      memory,
      extensions,
      values,
    },
  );
}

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
            name: path.at(-2) === "friction" ? "tried" : "need",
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

async function describeRequest(
  declared: ProgramDeclaration,
  args: readonly string[],
) {
  const resolution = await resolveInvocation(declared, args, settings);

  const inspector = await inspect(declared, resolution.values);

  switch (resolution.kind) {
    case "takeOver": {
      return describeHelp(inspector, resolution.request);
    }

    case "invocation": {
      return describeHelp(
        inspector,
        await findHelpTarget(
          inspector,
          resolution.parameters.flat().map(String),
        ),
      );
    }

    case "failure": {
      throw new Error(`${args.join(" ")} requests no help`);
    }
  }
}

async function readContract(declared: ProgramDeclaration, ...args: string[]) {
  let described: Awaited<ReturnType<typeof describeRequest>> | undefined;

  const { output } = await captureAction(async () => {
    described = await describeRequest(declared, args);
  });

  if (described === undefined) {
    throw new Error(`The help request failed: ${output}`);
  }

  return described.contract;
}

async function printHelp(
  declared: ProgramDeclaration,
  ...args: string[]
): Promise<string> {
  const contract = await readContract(declared, ...args);

  return renderDenseEntry(helpEntry(contract)).join("\n");
}

async function printHumanHelp(
  declared: ProgramDeclaration,
  ...args: string[]
): Promise<string> {
  const contract = await readContract(declared, ...args);

  const { isTTY, columns } = process.stdout;

  Object.assign(process.stdout, { isTTY: true, columns: 60 });

  const write = vi.spyOn(process.stdout, "write").mockImplementation(() => {
    return true;
  });

  onTestFinished(() => {
    Object.assign(process.stdout, { isTTY, columns });
    write.mockRestore();
  });

  createRichPrinter().print(helpEntry(contract), "log");

  return stripVTControlCharacters(
    write.mock.calls.map(([chunk]) => String(chunk)).join(""),
  );
}

function resolve(root: CommandDeclaration, ...args: string[]) {
  return resolveInvocation(program({ root }), args, settings);
}

describe("describeHelp", () => {
  test("lists each declaration once with every path mounting it, sibling groups folded and loaded options under their paths, loading no action", async () => {
    const load = vi.fn<() => Promise<() => void>>();

    const help = await printHelp(program({ root: createLogs(load) }), "help");

    expect(help).toContain("{friction,missing,pending} <command>");
    expect(help).toContain("{friction,missing} tap (aliases: t)");

    expect(help).toMatch(
      /^\{friction,missing,pending\} add \[options\]\n {2}--keywords <terms>\n {2}friction add: *\n {4}--tried <text> +\(required\)\n {2}\{missing,pending\} add: *\n {4}--need <text> +\(required\)$/mu,
    );

    expect(help).toContain(
      "--output <scenario>  print for the output scenario <scenario> instead of the detected one (choices: agent, json)",
    );

    expect(help).toMatch(/^help \[path\.\.\.\]/mu);
    expect(load).not.toHaveBeenCalled();
  });

  test("renders the help of a path as its --help does, through aliases", async () => {
    const declared = program({ root: createLogs(vi.fn()) });

    const help = await printHelp(declared, "help", "friction", "t");

    expect(help).toBe(await printHelp(declared, "friction", "tap", "--help"));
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
        "      --plumbing --help --next full contract: records --help",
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

    const listed = await readContract(declared, "--help");

    expect(
      listed.listings.flatMap(({ paths }) => paths).map(([name]) => name),
    ).not.toContain("hook");

    const all = await printHelp(declared, "--help", "--plumbing");

    expect(all).toMatch(
      /^hook <command> {2}Run the hooks\. {2}\(never chains, nor does any command below it\)$/mu,
    );

    expect(await printHelp(declared, "hook", "stop", "--help")).toMatch(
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

    const withoutChain = defaultExtensions.filter(({ name }) => {
      return name !== "chain";
    });

    await expect(printHelp(forwarding, "--help")).resolves.toMatch(
      /^lint .*takes no run options\) {2}\(never chains\)$/mu,
    );

    const { contract } = await describeHelp(
      await inspect(forwarding, {}, withoutChain),
      { path: [], commands: [forwarding.root] },
    );

    expect(renderDenseEntry(helpEntry(contract)).join("\n")).not.toContain(
      "chain",
    );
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

    expect(await printHelp(declared, "build", "--help")).toMatch(
      /^build\n {2}consider +Before releasing\.$/mu,
    );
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

    const help = await printHelp(declared, "--help");

    expect(help).toMatch(/^ {2}<ids\.\.\.> +\(separated by ","\)$/mu);

    expect(help).toMatch(
      /^ {2}--keywords <value> +\(repeatable; separated by ","\)$/mu,
    );
  });
});

describe("resolveInvocation", () => {
  test("fails on an unknown command, suggesting the closest name", async () => {
    const logs = createLogs(vi.fn());

    await expect(resolve(logs, "frction")).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "unknown command 'frction'\n(Did you mean friction?)",
        ),
      ],
    });

    await expect(resolve(logs, "missing", "ta")).resolves.toMatchObject({
      kind: "failure",
      errors: [new CommandUsageError("unknown command 'ta'")],
    });
  });

  test("fails on an unknown option, suggesting the closest flag", async () => {
    await expect(
      resolve(createLogs(vi.fn()), "friction", "add", "--tried", "x", "--trie"),
    ).resolves.toMatchObject({
      kind: "failure",
      errors: [
        new CommandUsageError(
          "unknown option '--trie'\n(Did you mean --tried?)",
        ),
      ],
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

    const { contract, failures } = await describeHelp(
      await inspect(program({ root })),
      { path: [], commands: [root] },
    );

    expect(renderDenseEntry(helpEntry(contract)).join("\n")).toMatch(
      /^x \[options\]\n {2}--kept$/mu,
    );

    expect(failures).toMatchObject([
      {
        message: "The options of 'program x' failed to load",
        cause: { message: "unreadable" },
      },
    ]);
  });
});
