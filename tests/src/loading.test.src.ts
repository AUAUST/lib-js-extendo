import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const run = promisify(execFile);

async function listLoaded(source: string): Promise<string> {
  const project = createTemporaryProject({
    "loading.mjs": String.raw`import { registerHooks } from "node:module";

const loaded = [];

registerHooks({
  load(url, context, nextLoad) {
    loaded.push(url);

    return nextLoad(url, context);
  },
});

${source}

process.stderr.write(loaded.join("\n"));
`,
  });

  const {
    stderr,
  } = await run(process.execPath, [project.resolve("loading.mjs")]);

  return stderr;
}

const surface = new URL("../../src/", import.meta.url).href;

function importOf(entry: string): string {
  return `await import(${JSON.stringify(`${surface}${entry}`)})`;
}

function domains(...names: string[]): RegExp {
  return new RegExp(`/src/(?:${names.join("|")})/`, "u");
}

const engines = /\/chainEngine\.ts|\/timingsEntry\.ts|\/extensions\/help\/(?:utils\/|operations\/(?:describe|find|load|print|read))/u;

const printers = /\/densePrinter\.ts|\/createRichPrinter\.ts|\/jsonPrinter\.ts/u;

const extensions = [
  "chain",
  "help",
  "output",
  "timings",
  "verbosity",
  "version",
];

describe("module loading", { timeout: binaryTimeout }, () => {
  test.each([
    {
      entry: "entry.ts",
      excluded: [
        domains("reports", "scenarios", "discovery", "launch", "testing"),
        /std-env/u,
        engines,
        printers,
      ],
    },
    {
      entry: "core/entry.ts",
      excluded: [/std-env/u, /\/src\/(?!core\/|entries\/)/u],
    },
    {
      entry: "launch/entry.ts",
      excluded: [/node_modules/u, /\/src\/(?!launch\/)/u],
    },
    ...extensions.map((name) => {
      return {
        entry: `extensions/${name}/entry.ts`,
        excluded: [
          engines,
          domains("scenarios", "discovery", "defaults", "launch", "testing"),
          new RegExp(`/src/extensions/(?!${name}/)`, "u"),
        ],
      };
    }),
    {
      entry: "reports/entry.ts",
      excluded: [domains("scenarios", "discovery")],
    },
    {
      entry: "scenarios/entry.ts",
      excluded: [
        domains("discovery"),
        /\/createRichPrinter\.ts|\/jsonPrinter\.ts/u,
      ],
    },
    {
      entry: "discovery/entry.ts",
      excluded: [domains("scenarios", "reports")],
    },
  ])("$entry loads no module kept out of it", async ({ entry, excluded }) => {
    const loaded = await listLoaded(`${importOf(entry)};`);

    expect(loaded).toContain(`/src/${entry}`);

    for (const pattern of excluded) {
      expect(loaded).not.toMatch(pattern);
    }
  });

  test("a run for the agent scenario loads neither the rich nor the JSON printer", async () => {
    const loaded = await listLoaded(`const { command, program, runProgram } = ${importOf("entry.ts")};

await runProgram(
  program({ root: command({ name: "cli", action: () => Promise.resolve(() => {}) }) }),
  { argv: ["node", "cli", "--output", "agent"] },
);`);

    expect(loaded).toContain("/src/reports/operations/densePrinter.ts");
    expect(loaded).not.toMatch(/createRichPrinter|jsonPrinter/u);
  });

  test("running a command loads neither extension's engine", async () => {
    const loaded = await listLoaded(`const { command, defaultExtensions, program, runProgram } = ${importOf("entry.ts")};
const { version } = ${importOf("extensions/version/entry.ts")};

await runProgram(
  program({ root: command({ name: "cli", subcommands: [command({ name: "leaf", action: () => Promise.resolve(() => {}) })] }) }),
  { argv: ["node", "cli", "leaf"], extensions: [...defaultExtensions, version("1.2.3")] },
);`);

    expect(loaded).toContain("/src/extensions/help/operations/help.ts");
    expect(loaded).not.toMatch(engines);
  });
});
