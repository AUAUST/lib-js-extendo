import { describe, expect, test, vi } from "vitest";

import { command, commandSource, extension, option } from "@auaust/extendo";
import { defaultExtensions } from "@auaust/extendo/extensions";

import { printRun } from "#tests/helpers/printRun.ts";

const leaf = command({ name: "leaf", action: vi.fn() });

describe("extension conflicts", () => {
  test("fails naming the extension and the command declaring one option", async () => {
    const root = command({
      name: "cli",
      options: [option({ name: "help", type: "boolean" })],
      action: vi.fn(),
    });

    expect(await printRun(root, undefined)).toContain(
      "The cli command and the help extension both declare the --help option",
    );
  });

  test("fails naming both extensions declaring one option", async () => {
    const root = command({ name: "cli", action: vi.fn() });

    const other = extension({
      name: "other",
      options: option({ name: "help", type: "boolean" }),
    });

    expect(await printRun(root, [...defaultExtensions, other])).toContain(
      "The help extension and the other extension both declare the --help option",
    );
  });

  test("fails naming the declarers of one short flag", async () => {
    const host = option({
      name: "host",
      type: "string",
      short: "h",
    });

    const sharing = command({
      name: "cli",
      options: [host],
      action: vi.fn(),
    });

    const repeating = command({
      name: "cli",
      options: [
        host,
        option({
          name: "hidden",
          type: "boolean",
          short: "h",
        }),
      ],
      action: vi.fn(),
    });

    const other = extension({ name: "other", options: host });

    expect(await printRun(sharing, undefined)).toContain(
      "The cli command and the help extension both declare the -h option",
    );

    expect(await printRun(repeating, [])).toContain(
      "The cli command declares the -h option twice",
    );

    expect(await printRun(leaf, [...defaultExtensions, other])).toContain(
      "The help extension and the other extension both declare the -h option",
    );
  });

  test("fails naming the declarers of two options whose values share a key", async () => {
    const dashed = option({ name: "foo-bar", type: "string" });
    const camel = option({ name: "fooBar", type: "string" });

    const repeating = command({
      name: "cli",
      options: [dashed, () => [camel]],
      action: vi.fn(),
    });

    const first = extension({ name: "first", options: dashed });
    const second = extension({ name: "second", options: camel });

    expect(await printRun(repeating, [])).toContain(
      "The cli command declares the --foo-bar and --fooBar options, whose values share the fooBar key",
    );

    expect(await printRun(leaf, [first, second])).toContain(
      "The first extension and the second extension declare the --foo-bar and --fooBar options, whose values share the fooBar key",
    );
  });

  test("fails naming the command's option conflicting with one the run lacks, never an extension's", async () => {
    const root = command({
      name: "cli",
      options: [
        option({
          name: "strict",
          type: "boolean",
          conflicts: ["quiet"],
        }),
      ],
      action: vi.fn(),
    });

    const partial = extension({
      name: "partial",
      options: option({
        name: "brief",
        type: "boolean",
        conflicts: ["absent"],
      }),
    });

    expect(await printRun(root, [])).toContain(
      "The cli command declares the --strict option as conflicting with --quiet, which neither it nor an extension of the run declares",
    );

    expect(await printRun(root, undefined)).toBe("");
    expect(await printRun(leaf, [partial], "--brief")).toBe("");

    const present = command({
      name: "cli",
      options: [option({ name: "absent", type: "boolean" })],
      action: vi.fn(),
    });

    expect(await printRun(present, [partial], "--absent", "--brief")).toBe(
      "option '--absent' cannot be used with option '--brief'\n",
    );
  });

  test("keeps a layer's failure over the conflicts naming its options", async () => {
    const root = command({
      name: "cli",
      options: [
        option({
          name: "strict",
          type: "boolean",
          conflicts: ["loaded"],
        }),
        () => Promise.reject(new Error("layer failed")),
      ],
      action: vi.fn(),
    });

    expect(await printRun(root, undefined)).toContain("layer failed");
  });

  test("keeps the values of a command's option and an extension's sharing a key apart", async () => {
    const action = vi.fn();
    const set = vi.fn();

    const root = command({
      name: "cli",
      options: [option({ name: "foo-bar", type: "string" })],
      action,
    });

    const other = extension({
      name: "other",
      options: option({ name: "fooBar", type: "string" }),
      set: { options: ["fooBar"], engine: set },
    });

    await printRun(root, [other], "--foo-bar", "own", "--fooBar", "run");

    expect(action).toHaveBeenCalledWith({ fooBar: "own" });

    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({
        values: { fooBar: "run" },
      }),
    );
  });

  test("fails naming the program and the extension declaring one command", async () => {
    const root = command({
      name: "cli",
      subcommands: [leaf, command({ name: "help", action: vi.fn() })],
    });

    expect(await printRun(root, undefined, "leaf")).toContain(
      "The cli program and the help extension both declare the help command",
    );
  });

  test("fails naming both extensions declaring one command", async () => {
    const root = command({ name: "cli", subcommands: [leaf] });

    const other = extension({
      name: "other",
      commands: command({ name: "help", action: vi.fn() }),
    });

    expect(
      await printRun(root, [...defaultExtensions, other], "leaf"),
    ).toContain(
      "The help extension and the other extension both declare the help command",
    );
  });

  test("keeps its command over a shadowable source's, conflicting with any other's", async () => {
    const action = vi.fn();

    function createRoot(shadowable: boolean) {
      return command({
        name: "cli",
        subcommands: [
          commandSource({
            label: "scripts",
            commands: () => {
              return [leaf, command({ name: "help", action })];
            },
            shadowable,
          }),
        ],
      });
    }

    const listed = await printRun(createRoot(true), undefined, "--help");

    expect(listed).toContain("commands  leaf, help");
    expect(await printRun(createRoot(true), undefined, "help")).toBe(listed);
    expect(action).not.toHaveBeenCalled();

    expect(await printRun(createRoot(false), undefined, "--help")).toContain(
      "The 'help' command in 'cli' comes from both the help extension loader and the scripts loader",
    );
  });

  test("keeps its command over a source built to claim its precedence", async () => {
    const action = vi.fn();

    const claiming = {
      ...commandSource({ commands: command({ name: "help", action }) }),
      shadowable: true,
      reserved: true,
    };

    const root = command({ name: "cli", subcommands: [leaf, claiming] });

    expect(await printRun(root, undefined, "help")).toContain(
      "commands  leaf, help",
    );

    expect(action).not.toHaveBeenCalled();
  });
});
