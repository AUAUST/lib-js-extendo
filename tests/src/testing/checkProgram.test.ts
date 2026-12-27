import { describe, expect, it, vi } from "vitest";

import {
  argument,
  command,
  commandMount,
  commandSource,
  defer,
  extension,
  getRunContext,
  option,
  program,
  type CommandDeclaration,
  type SubcommandSource,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { checkProgram } from "@auaust/extendo/testing";
import { noop } from "@auaust/toolkit";
import { toPromise } from "@auaust/toolkit/async";

function fail(): never {
  throw new Error("unreadable");
}

function reject(): Promise<never> {
  return Promise.reject(new Error("unreadable"));
}

function flag(name: string, conflicts: readonly string[] = []) {
  return option({
    name,
    type: "boolean",
    conflicts,
  });
}

function leaf(name: string, options = [flag("own")]): CommandDeclaration {
  return command({
    name,
    options,
    action: noop,
  });
}

function demo(...subcommands: SubcommandSource[]) {
  return program({ root: command({ name: "demo", subcommands }) });
}

async function readMistakes(
  ...parameters: Parameters<typeof checkProgram>
): Promise<string> {
  const error: unknown = await checkProgram(...parameters).then(
    () => {},
    (thrown: unknown) => thrown,
  );

  expect(error).toBeInstanceOf(AggregateError);

  return String(error);
}

describe("checkProgram", () => {
  it("names every mistaken command by its path in one error", async () => {
    const mistakes = await readMistakes(
      demo(
        leaf("conflict", [flag("own", ["absent"])]),
        leaf("clash", [flag("help")]),
        command({
          name: "group",
          subcommands: [
            command({
              name: "misplaced",
              arguments: [
                argument({ name: "all", variadic: true }),
                argument({ name: "last" }),
              ],
              action: noop,
            }),
            leaf("twice"),
            leaf("twice"),
            leaf("beside", [flag("own", ["missing"])]),
          ],
        }),
        commandMount({
          name: "mount",
          origin: "mount.ts",
          load: reject,
        }),
      ),
    );

    for (const path of [
      "conflict",
      "clash",
      "group misplaced",
      "group twice",
      "group beside",
      "mount",
    ]) {
      expect(mistakes).toContain(`'demo ${path}' is mistaken`);
    }

    expect(mistakes).toContain("--absent");
    expect(mistakes).toContain("--help");
    expect(mistakes).toContain("after the variadic 'all'");
    expect(mistakes).toContain("comes twice");
    expect(mistakes).toContain("failed to load from mount.ts");
    expect(mistakes).toContain("Caused by: unreadable");
  });

  it("reports what each check of one command finds, plumbing included", async () => {
    const mistakes = await readMistakes(
      demo(
        command({
          name: "hidden",
          annotations: [helpNotes({ plumbing: true })],
          description: reject,
          arguments: [
            argument({ name: "maybe", optional: true }),
            argument({ name: "needed" }),
          ],
          options: [flag("own", ["absent"]), flag("own")],
          action: noop,
        }),
      ),
    );

    expect(mistakes).toContain("'demo hidden' is mistaken");
    expect(mistakes).toContain("unreadable");
    expect(mistakes).toContain("required 'needed'");
    expect(mistakes).toContain("--absent");
    expect(mistakes).toContain("--own option twice");
  });

  it("blames no conflict on options that failed to load", async () => {
    const declared = command({
      name: "partial",
      options: [flag("own", ["loaded"]), reject],
      action: noop,
    });

    await expect(checkProgram(demo(declared))).rejects.toMatchObject({
      message: "The declaration of 'demo partial' is mistaken",
      cause: { message: "unreadable" },
    });
  });

  it("finds a source failing to answer for a command it lists", async () => {
    const source = commandSource({ commands: [leaf("listed")], find: fail });

    await expect(checkProgram(demo(source))).rejects.toThrow(
      "'demo listed' is mistaken",
    );
  });

  it("checks with the extensions given, reporting those mistaken", async () => {
    const declared = demo(leaf("site", [flag("own", ["site"])]));

    await expect(
      checkProgram(declared, {
        extensions: [extension({ name: "sites", options: [flag("site")] })],
      }),
    ).resolves.toEqual({ unavailable: [] });

    const mistakes = await readMistakes(declared, {
      extensions: [
        extension({ name: "claiming", commands: [leaf("site")] }),
        extension({ name: "unloaded", options: [reject] }),
      ],
    });

    expect(mistakes).toContain("extension at position 1 is mistaken");
    expect(mistakes).toContain("both declare the site command");
    expect(mistakes).toContain("extension at position 2 is mistaken");
    expect(mistakes).not.toContain("conflicting");
  });

  it("reports what the options of an extension fail to load", async () => {
    const mistakes = await readMistakes(demo(leaf("site")), {
      extensions: [
        extension({
          name: "unread",
          options: [
            option({
              name: "theme",
              type: "string",
              description: reject,
              choices: () => toPromise([1] as never),
            }),
          ],
        }),
      ],
    });

    expect(mistakes).toContain("The declaration of the 'unread' extension");
    expect(mistakes).toContain("unreadable");
    expect(mistakes).toContain("choices of 'theme' load no list of strings");
  });

  it("lists an unavailable mount without loading it", async () => {
    const load = vi.fn(reject);

    const group = command({
      name: "group",
      subcommands: [
        commandMount({
          name: "absent",
          origin: "absent.ts",
          check: () => toPromise("not installed"),
          load,
        }),
      ],
    });

    await expect(checkProgram(demo(group))).resolves.toEqual({
      unavailable: [{ path: ["group", "absent"], reason: "not installed" }],
    });

    expect(load).not.toHaveBeenCalled();
  });

  it("calls no action, and ends in a group holding itself", async () => {
    const action = vi.fn(fail);

    const looping: CommandDeclaration = command({
      name: "looping",
      subcommands: () => {
        return [looping, command({ name: "leaf", action })];
      },
      action,
    });

    await expect(checkProgram(demo(looping))).resolves.toEqual({
      unavailable: [],
    });

    expect(action).not.toHaveBeenCalled();
  });

  it("loads within a run of the program, cleaned up and silent", async () => {
    const write = vi.spyOn(process.stdout, "write");
    const cleanup = vi.fn();
    const reading = vi.fn();

    const declared = demo(
      command({
        name: "reading",
        options: () => {
          const { reporter, run } = getRunContext();

          defer(cleanup);
          reporter.log("loading");
          process.stdout.write("loading");

          reading(run.program?.options.map(({ name }) => name));

          return [flag("own")];
        },
        action: noop,
      }),
    );

    await expect(checkProgram(declared)).resolves.toEqual({ unavailable: [] });

    expect(reading).toHaveBeenCalledExactlyOnceWith(
      expect.arrayContaining(["help"]),
    );

    expect(cleanup).toHaveBeenCalledOnce();
    expect(write).not.toHaveBeenCalled();

    write.mockRestore();
  });
});
