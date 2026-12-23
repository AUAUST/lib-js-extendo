import { afterEach, describe, expect, test, vi } from "vitest";

import {
  command,
  commandMount,
  commandSource,
  option,
  program,
  runProgram,
} from "@auaust/extendo";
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
