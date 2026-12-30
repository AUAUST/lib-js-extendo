import { describe, expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { runScript } from "#tests/helpers/runScript.ts";

import manifest from "#package.json" with { type: "json" };

function createHost(resolveEntry: (specifier: string) => string): string {
  const main = JSON.stringify(resolveEntry("@auaust/extendo"));

  return `import { join } from "node:path";

import { annotation, command, commandMount, extension, getReporter, program } from ${main};
import { launch } from ${JSON.stringify(resolveEntry("@auaust/extendo/launch"))};

const script = annotation("host-scripts");

const own = command({ name: "own", action: async () => () => getReporter().log("own ran") });

const mounted = commandMount({
  name: "script",
  origin: "script.ts",
  annotations: [script.write({ served: true })],
  load: async () => command({
    name: "script",
    options: [async () => {
      getReporter().warn("options loaded");

      return [];
    }],
    action: async () => () => getReporter().log("script ran"),
  }),
});

const pick = extension({
  name: "pick",
  redirect: {
    engine: { answers: async () => true, redirect: async () => ["script"] },
  },
});

await launch(async () => ({
  program: program({ root: command({ name: "cli", subcommands: [own, mounted] }) }),
  extensions: (defaults) => [pick, ...defaults],
  project: {
    directory: import.meta.dirname,
    ...(process.env.EVERY_RUN === undefined && {
      runs: ({ commands }) => commands.some((each) => script.read(each).served === true),
    }),
  },
}));
`;
}

function createRunner(main: string): string {
  return `export * from ${main};

import { runProgram as run } from ${main};

export async function runProgram(...given) {
  process.stdout.write("[project]");

  await run(...given);
}
`;
}

const otherProtocol = `export class CommandUsageError extends Error {
  [Symbol.for("@auaust/extendo/usage-error")] = 2;
}
`;

export function describeProjectLaunch(
  resolveEntry: (specifier: string) => string,
): void {
  const main = JSON.stringify(resolveEntry("@auaust/extendo"));
  const host = createHost(resolveEntry);

  const runner = createRunner(main);

  function run(
    args: readonly string[],
    {
      version = "999.0.0",
      copy = runner,
      env = {},
    }: {
      version?: string | undefined;
      copy?: string;
      env?: Record<string, string>;
    } = {},
  ) {
    const directory = "node_modules/@auaust/extendo";

    return runScript(
      host,
      args,
      {
        ...process.env,
        ...env,
      },
      {
        [`${directory}/package.json`]: JSON.stringify({
          name: manifest.name,
          version,
          type: "module",
          exports: "./index.js",
        }),
        [`${directory}/index.js`]: copy,
      },
    );
  }

  describe.concurrent(
    "launch for a project",
    { timeout: binaryTimeout },
    () => {
      test.each([
        ["a newer copy", "999.0.0"],
        ["a copy of the same version", manifest.version],
      ])(
        "runs the chosen command on %s, reporting once",
        async (_, version) => {
          const ended = await run(["script"], { version });

          expect(ended).toMatchObject({
            code: 0,
            stdout: expect.stringMatching(/^\[project\][^[]*script ran\n$/u),
          });

          expect(
            `${ended.stdout}${ended.stderr}`.match(/options loaded/gu),
          ).toHaveLength(1);
        },
      );

      test("runs every other command on the program's copy", async () => {
        await expect(run(["own"])).resolves.toMatchObject({
          code: 0,
          stdout: "own ran\n",
        });
      });

      test("runs every command on the project's copy when told no choice", async () => {
        const { stdout } = await run(["own"], {
          env: { EVERY_RUN: "1" },
        });

        expect(stdout).toBe("[project]own ran\n");
      });

      test("runs the chosen command on the program's copy over an older one", async () => {
        const { stdout } = await run(["script"], { version: "0.0.1" });

        expect(stdout).toContain("script ran");
        expect(stdout).not.toContain("[project]");
      });

      test("runs every command on the program's copy where the project has none", async () => {
        const { code, stdout } = await runScript(host, ["script"]);

        expect(code).toBe(0);
        expect(stdout).toContain("script ran");
      });

      test.each([
        ["a chain holding the command", ["own", "--next", "script"]],
        ["an option only the project's copy may know", ["script", "--later"]],
        ["such an option in a chain", ["own", "--next", "script", "--later"]],
        ["the command's help", ["script", "--help"]],
        ["the command a redirect leads to", []],
      ])("runs %s on the project's copy", async (_, args) => {
        const { stdout } = await run(args);

        expect(stdout).toMatch(/^\[project\]/u);
      });

      test.each([
        ["chosen by command", {}],
        ["unchosen", { EVERY_RUN: "1" }],
      ])(
        "fails a run on a copy of another protocol, naming what to align, %s",
        async (_, env) => {
          const {
            code,
            stdout,
            stderr,
          } = await run(["script", "--output", "json"], {
            version: "0.0.1",
            copy: otherProtocol,
            env,
          });

          const printed = `${stdout}${stderr}`;

          expect(code).toBe(1);
          expect(printed).toMatch(/0\.0\.1.*protocol version 2.*version 1/u);
          expect(printed).toContain("align the versions of @auaust/extendo");
          expect(printed).toMatch(/^\{/u);
          expect(printed).not.toContain("script ran");
        },
      );

      test("fails a run on a copy that does not load", async () => {
        const {
          code,
          stderr,
        } = await run(["script"], { copy: "import './none.js';" });

        expect(code).toBe(1);
        expect(stderr).toContain("does not load");
      });
    },
  );
}
