import { afterEach, describe, expect, test, vi } from "vitest";

import {
  command,
  commandMount,
  commandSource,
  extension,
  option,
  program,
  runProgram,
  type ExtensionDeclaration,
} from "@auaust/extendo";
import { defaultExtensions } from "@auaust/extendo/extensions";
import { captureProgram } from "@auaust/extendo/testing";
import { noop } from "@auaust/toolkit";

function fail(): never {
  throw new Error("declaration failed");
}

const leaf = command({ name: "leaf", action: noop });

const broken = program({
  root: command({
    name: "demo",
    subcommands: [
      leaf,
      command({
        name: "options",
        options: [() => Promise.reject(new Error("declaration failed"))],
        action: noop,
      }),
      command({
        name: "group",
        options: [() => Promise.reject(new Error("declaration failed"))],
        subcommands: [leaf],
      }),
      command({
        name: "conflict",
        options: [
          option({
            name: "own",
            type: "boolean",
            description: "Own.",
            conflicts: ["absent"],
          }),
        ],
        action: noop,
      }),
      commandMount({
        name: "mount",
        origin: "mount.ts",
        load: () => Promise.reject(new Error("declaration failed")),
      }),
      commandSource({
        commands: fail,
        find: (name) => {
          return name === "found" ? fail() : undefined;
        },
      }),
    ],
  }),
});

const paths = [
  "options",
  "group leaf",
  "conflict",
  "mount",
  "found",
  "leaf --next mount",
];

afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
});

describe.each(paths)("a run of %s failing to load", (path) => {
  const args = path.split(" ");

  test("prints nothing under --silent, wherever it stands", async () => {
    const after = await captureProgram(broken, [...args, "--silent"]);

    const before = await captureProgram(broken, ["--silent", ...args]);

    expect(after).toMatchObject({ output: "", exitCode: 1 });
    expect(before).toMatchObject({ output: "", exitCode: 1 });
    expect(after.failure).toBeInstanceOf(Error);
  });

  test("prints JSON under --output json", async () => {
    const written: string[] = [];

    vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      written.push(String(chunk));

      return true;
    });

    await runProgram(broken, {
      argv: ["node", "demo", ...args, "--output", "json"],
    });

    expect(JSON.parse(written[0] ?? "")).toMatchObject({ report: "error" });
  });
});

const sound = program({
  root: command({ name: "demo", subcommands: [leaf] }),
});

function flag(name: string) {
  return option({
    name,
    type: "boolean",
    description: "A flag.",
  });
}

const unloaded = extension({
  name: "unloaded",
  options: [() => Promise.reject(new Error("declaration failed"))],
});

async function runWith(
  extensions: readonly ExtensionDeclaration[],
  args: readonly string[],
) {
  const written: string[] = [];

  vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
    written.push(String(chunk));

    return true;
  });

  await runProgram(sound, {
    argv: ["node", "demo", "leaf", ...args],
    extensions,
  });

  return written;
}

describe.each([
  {
    name: "whose options fail to load",
    broken: unloaded,
  },
  {
    name: "declaring a command of the program",
    broken: extension({ name: "claiming", commands: [leaf] }),
  },
  {
    name: "whose set engine fails",
    broken: extension({
      name: "failing",
      options: [flag("failing")],
      set: { options: ["failing"], engine: fail },
    }),
    args: ["--failing"],
  },
])("a run with an extension $name", ({ broken: failing, args = [] }) => {
  test.each([
    { position: "first", extensions: [failing, ...defaultExtensions] },
    { position: "last", extensions: [...defaultExtensions, failing] },
  ])(
    "reports under the run options given, it $position",
    async ({ extensions }) => {
      const silent = await runWith(extensions, [...args, "--silent"]);

      expect(silent).toEqual([]);
      expect(process.exitCode).toBe(1);

      const [
        json = "",
      ] = await runWith(extensions, [...args, "--output", "json"]);

      expect(JSON.parse(json)).toMatchObject({ report: "error" });
    },
  );
});

test("a value given as an extension that is none fails alone", async () => {
  const written = await runWith(
    // @ts-expect-error -- a caller without types gives any value
    [...defaultExtensions, undefined],
    [],
  );

  expect(written.join("")).toContain("is no extension: undefined");
  expect(written.join("")).not.toContain("destructure");
});

test("an extension failing to report on the run keeps no other from it", async () => {
  const wrapped = vi.fn();

  const written = await runWith(
    [
      extension({
        name: "failing",
        options: [flag("failing")],
        wrap: { options: ["failing"], engine: fail },
      }),
      extension({
        name: "later",
        options: [flag("later")],
        wrap: {
          options: ["later"],
          engine: () => {
            wrapped();
          },
        },
      }),
    ],
    ["--failing", "--later"],
  );

  expect(wrapped).toHaveBeenCalledOnce();
  expect(written.join("")).toContain("declaration failed");
});
