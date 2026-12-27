import { spawn } from "node:child_process";
import { once } from "node:events";

import { beforeEach, expect, test, vi } from "vitest";

import { includes } from "@auaust/toolkit/string";

import { command, commandSource, program } from "#declarations";
import { directorySource, listPrograms } from "#discovery";
import { pathExists } from "#discovery/operations/pathExists.ts";
import { captureProgram } from "#testing";
import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { getFixture } from "#tests/helpers/getFixture.ts";
import { getSourceEntry } from "#tests/helpers/getSourceEntry.ts";

vi.mock(import("#discovery/operations/pathExists.ts"), async (load) => {
  const filesystem = await load();

  return { ...filesystem, pathExists: vi.fn(filesystem.pathExists) };
});

beforeEach(() => {
  vi.mocked(pathExists).mockClear();
});

test("lists only subdirectories holding a program, without loading it", async () => {
  const project = createTemporaryProject({
    "scripts/foo/program.ts": 'throw new Error("loaded");\n',
    "scripts/shared/index.ts": "",
  });

  expect(
    await listPrograms({
      directories: [project.resolve("scripts")],
      entry: "program.ts",
      executable: "executable.ts",
    }),
  ).toStrictEqual([
    {
      name: "foo",
      file: project.resolve("scripts/foo/program.ts"),
      kind: "entry",
    },
  ]);
});

test("looks into no other subdirectory when asked for one name", async () => {
  const source = directorySource({
    directories: [getFixture("programs/scripts")],
    entry: "index.ts",
    executable: "executable.ts",
  });

  await expect(source.find?.("greet")).resolves.toMatchObject({
    name: "greet",
  });

  await expect(source.find?.("../scripts/greet")).resolves.toBeUndefined();

  expect(vi.mocked(pathExists).mock.calls).toEqual([
    [getFixture("programs/scripts/greet/index.ts")],
  ]);
});

test.each([
  [
    { directories: "scripts", entry: "index.ts" },
    "`directories` takes a list of paths, not 'scripts'",
  ],
  [
    { directories: ["scripts"], entry: undefined },
    "`entry` takes a file name, not undefined",
  ],
])("names the setting of a wrong shape", async (settings, message) => {
  await expect(
    listPrograms(settings as unknown as Parameters<typeof listPrograms>[0]),
  ).rejects.toThrow(message);
});

test(
  "ends an interrupted run once the executable it runs has cleaned up",
  async () => {
    const project = createTemporaryProject({
      "scripts/slow/run.mjs": `process.on("SIGTERM", () => {
  setTimeout(() => {
    console.log("cleaned");
    process.exit();
  }, 200);
});
setInterval(() => {}, 1000);
console.log("ready");
`,
      "cli.mjs": `import { command, program, runProgram } from ${JSON.stringify(getSourceEntry("@auaust/extendo"))};
import { directorySource } from ${JSON.stringify(getSourceEntry("@auaust/extendo/discovery"))};

runProgram(program({ root: command({ name: "cli", subcommands: [
  directorySource({ directories: ["scripts"], entry: "index.mjs", executable: "run.mjs" }),
] }) }));
`,
    });

    const child = spawn(
      process.execPath,
      [project.resolve("cli.mjs"), "slow"],
      {
        cwd: project.resolve("."),
        timeout: binaryTimeout / 2,
      },
    );

    let printed = "";

    child.stdout.setEncoding("utf-8").on("data", (chunk: string) => {
      printed += chunk;

      if (includes(chunk, "ready")) {
        child.kill("SIGTERM");
      }
    });

    const [, signal] = await once(child, "exit");

    expect(signal).toBe("SIGTERM");
    expect(printed).toBe("ready\ncleaned\n");
  },
  binaryTimeout,
);

test("names the subdirectory whose name no argument can match", async () => {
  const project = createTemporaryProject({ "scripts/-dashed/program.ts": "" });

  const { failure } = await captureProgram(
    program({
      root: command({
        name: "demo",
        subcommands: [
          commandSource({
            commands: directorySource({
              directories: [project.resolve("scripts")],
              entry: "program.ts",
            }).commands,
          }),
        ],
      }),
    }),
    ["absent"],
  );

  expect(String(failure)).toContain(
    project.resolve("scripts/-dashed/program.ts"),
  );
});
