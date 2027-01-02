import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, test } from "vitest";

import {
  filter,
  flatMap,
  includes,
  join,
  map,
  toSorted,
} from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";
import {
  endsWith,
  raw,
  split,
  includes as toolkitIncludes,
} from "@auaust/toolkit/string";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { runScript } from "#tests/helpers/runScript.ts";

import manifest from "../../package.json" with { type: "json" };

type ResolveEntry = (specifier: string) => string;

function readSources(url: string): readonly string[] {
  const sourceMap = new URL(`${url}.map`);

  if (
    toolkitIncludes(url, "/node_modules/") ||
    sourceMap.protocol !== "file:" ||
    !existsSync(sourceMap)
  ) {
    return [url];
  }

  const { sources }: {
    sources: readonly string[];
  } = JSON.parse(readFileSync(sourceMap, "utf-8"));

  return [url, ...map(sources, (source) => new URL(source, sourceMap).href)];
}

async function listLoaded(script: string): Promise<string> {
  const {
    code,
    stderr,
  } = await runScript(raw`import { registerHooks } from "node:module";

const loaded = [];

registerHooks({
  load(url, context, nextLoad) {
    loaded.push(url);

    return nextLoad(url, context);
  },
});

${script}

const builtins = process.moduleLoadList
  .filter((name) => name.startsWith("NativeModule "))
  .map((name) => name.replace("NativeModule ", "node:"));

process.stderr.write([...loaded, ...builtins].join("\n"));
`);

  expect(code, stderr).toBe(0);

  const urls = filter(split(stderr, "\n"), (line) => URL.canParse(line));

  return join(flatMap(urls, readSources), "\n");
}

function listKnownModules(): string {
  const source = new URL("../../src/", import.meta.url);

  return [
    ...readdirSync(fileURLToPath(source), { recursive: true }).map((path) => {
      return new URL(String(path), source).href;
    }),
    ...map(keys(manifest.dependencies), (name) => {
      return `/node_modules/${name}/`;
    }),
  ].join("\n");
}

function domains(...names: string[]): RegExp[] {
  return names.map((name) => {
    return new RegExp(`/src/${name}/`, "u");
  });
}

const environment = /\/node_modules\/std-env\//u;

const costlyBuiltins = /^node:(?:perf_hooks|worker_threads)$/mu;

const suggestions = /\/node_modules\/leven\//u;

const engines = [
  /\/chainEngine\.ts/u,
  /\/navigatorEngine\.ts/u,
  /\/extensions\/navigator\/(?:factories|operations|utils)\//u,
  /\/timingsEntry\.ts/u,
  /\/extensions\/help\/adapters\//u,
  /\/extensions\/help\/operations\//u,
  /\/extensions\/help\/utils\//u,
  /\/extensions\/version\/operations\//u,
];

const statusLine = /\/createStatusLine\.ts/u;

const loadedPrinters = [/\/createRichPrinter\.ts/u, /\/jsonPrinter\.ts/u];

const extensions = [
  "chain",
  "help",
  "navigator",
  "output",
  "timings",
  "verbosity",
  "version",
];

const cases: readonly {
  readonly entry: string;
  readonly excluded: readonly RegExp[];
}[] = [
  {
    entry: ".",
    excluded: [
      environment,
      suggestions,
      /\/src\/(?!declarations\/|defaults\/)[^/\n]+\//u,
      /\/defaultOutput\.ts/u,
    ],
  },
  {
    entry: "./engine",
    excluded: [
      environment,
      suggestions,
      /\/src\/(?!engine\/|declarations\/|entries\/)[^/\n]+\//u,
    ],
  },
  {
    entry: "./extensions",
    excluded: [
      ...engines,
      ...domains(
        "engine",
        "scenarios",
        "discovery",
        "defaults",
        "launch",
        "testing",
      ),
    ],
  },
  {
    entry: "./launch",
    excluded: [/\/node_modules\//u, /\/src\/(?!launch\/)[^/\n]+\//u],
  },
  ...map(extensions, (name) => {
    return {
      entry: `./${name}`,
      excluded: [
        ...engines,
        ...domains(
          "engine",
          "scenarios",
          "discovery",
          "defaults",
          "launch",
          "testing",
        ),
        new RegExp(raw`/src/extensions/(?!${name}/)[^/\n]+/`, "u"),
      ],
    };
  }),
  {
    entry: "./reports",
    excluded: [...domains("engine", "scenarios", "discovery"), statusLine],
  },
  {
    entry: "./scenarios",
    excluded: [...domains("engine", "discovery"), ...loadedPrinters],
  },
  {
    entry: "./discovery",
    excluded: domains("engine", "scenarios", "reports"),
  },
  {
    entry: "./executables",
    excluded: [/\/src\/(?!executables\/)[^/\n]+\//u],
  },
  {
    entry: "./testing",
    excluded: [
      ...domains("discovery", "launch"),
      ...engines,
      ...loadedPrinters,
    ],
  },
  {
    entry: "./eslint",
    excluded: [/\/src\/(?!eslint\/|declarations\/)[^/\n]+\//u],
  },
  {
    entry: "./agents",
    excluded: [/\/src\/(?!agents\/)[^/\n]+\//u],
  },
];

export function describeLoading(
  resolveEntry: ResolveEntry,
  unused: readonly RegExp[] = [],
): void {
  function resolvePath(entry: string): string {
    return resolveEntry(`${manifest.name}${entry.slice(1)}`);
  }

  function importOf(entry: string): string {
    return `await import(${JSON.stringify(resolvePath(entry))})`;
  }

  describe("module loading", { timeout: binaryTimeout }, () => {
    test("covers every code entry, each pattern matching a module that exists", () => {
      const known = listKnownModules();

      expect(toSorted(map(cases, ({ entry }) => entry))).toEqual(
        toSorted(
          filter(keys(manifest.exports), (entry) => !endsWith(entry, ".md")),
        ),
      );

      for (const pattern of flatMap(cases, ({ excluded }) => excluded)) {
        expect(known).toMatch(pattern);
      }
    });

    test.each(cases)(
      "$entry loads no module kept out of it",
      async ({ entry, excluded }) => {
        const loaded = await listLoaded(`${importOf(entry)};`);

        expect(loaded).toContain(resolvePath(entry));

        for (const pattern of excluded) {
          expect(loaded).not.toMatch(pattern);
        }

        expect(toolkitIncludes(loaded, "/src/executables/")).toBe(
          includes(["./executables", "./testing"], entry),
        );

        expect(toolkitIncludes(loaded, "/src/eslint/")).toBe(
          entry === "./eslint",
        );
      },
    );

    test.each([
      { args: ["leaf", "--bogus"], suggests: true },
      { args: ["leaf", "--bogus", "--help"], suggests: false },
      { args: ["broken", "--bogus"], suggests: false },
      { args: ["leaf", "--bogus", "unreadable"], suggests: false },
    ])(
      "$args loads what suggests a name: $suggests",
      async ({ args, suggests }) => {
        const loaded = await listLoaded(`const { argument, command, program, runProgram } = ${importOf(".")};

function fail() {
  throw new Error("unreadable");
}

const action = () => {};

await runProgram(
  program({
    root: command({
      name: "cli",
      subcommands: [
        command({ name: "leaf", arguments: [argument({ name: "value", optional: true, parse: fail })], action }),
        command({ name: "broken", options: [fail], action }),
      ],
    }),
  }),
  { argv: ["node", "cli", ...${JSON.stringify(args)}] },
);

process.exitCode = 0;`);

        expect(toolkitIncludes(loaded, "/node_modules/leven/")).toBe(suggests);
      },
    );

    test("a run away from a terminal loads its printer alone, and nothing Node or std-env loads slowly", async () => {
      const loaded = await listLoaded(`const { command, program, runProgram } = ${importOf(".")};

await runProgram(
  program({ root: command({ name: "cli", action: () => Promise.resolve(() => {}) }) }),
  { argv: ["node", "cli"] },
);`);

      expect(loaded).toContain("/src/reports/adapters/densePrinter.ts");

      for (const excluded of [
        ...loadedPrinters,
        environment,
        costlyBuiltins,
        ...unused,
      ]) {
        expect(loaded).not.toMatch(excluded);
      }
    });

    test.each([
      { reported: "progress", shows: true },
      { reported: "log", shows: false },
    ])(
      "a run for a person reporting $reported loads the status line: $shows",
      async ({ reported, shows }) => {
        const loaded = await listLoaded(`const { command, getRunContext, program, runProgram } = ${importOf(".")};

process.stderr.isTTY = true;
process.env.TERM = "xterm";

await runProgram(
  program({
    root: command({
      name: "cli",
      async action() {
        getRunContext().reporter.${reported}("working");

        await new Promise((resolve) => setTimeout(resolve, 200));
      },
    }),
  }),
  { argv: ["node", "cli", "--output", "human"] },
);`);

        expect(loaded).toContain("/src/reports/adapters/createRichPrinter.ts");

        expect(toolkitIncludes(loaded, "/createStatusLine.ts")).toBe(shows);
      },
    );

    test("running a command loads no extension's engine", async () => {
      const loaded = await listLoaded(`const { command, program, runProgram } = ${importOf(".")};
const { defaultExtensions } = ${importOf("./extensions")};
const { version } = ${importOf("./version")};

await runProgram(
  program({ root: command({ name: "cli", subcommands: [command({ name: "leaf", action: () => Promise.resolve(() => {}) })] }) }),
  { argv: ["node", "cli", "leaf"], extensions: [...defaultExtensions, version("1.2.3")] },
);`);

      expect(loaded).toContain("/src/extensions/help/declarers/help.ts");

      for (const engine of engines) {
        expect(loaded).not.toMatch(engine);
      }
    });
  });
}
