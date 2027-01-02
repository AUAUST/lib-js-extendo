import { describe, expect, test, vi } from "vitest";

import { command, CommandUsageError, option } from "@auaust/extendo";
import { toPromise } from "@auaust/toolkit/async";

import { runDefinition } from "#tests/helpers/runDefinition.ts";

describe("command subcommands", () => {
  function createLoadingProgram() {
    const action = vi.fn();

    const load = vi.fn(() => {
      return toPromise([
        option({
          name: "extra",
          type: "boolean",
          description: "an extra option",
        }),
      ]);
    });

    const root = command({
      name: "program",
      subcommands: [
        command({
          name: "leaf",
          options: [
            option({
              name: "base",
              type: "boolean",
              description: "an option known at registration",
            }),
            load,
          ],
          action: () => toPromise(action),
          parse(options, _invocation) {
            return [options];
          },
        }),
        command({ name: "other", action: () => toPromise(() => {}) }),
      ],
    });

    return {
      action,
      load,
      run(...args: string[]) {
        return runDefinition(root, ...args);
      },
    };
  }

  test("loads the action of the group itself only when no subcommand is named", async () => {
    const own = vi.fn();

    const load = vi.fn(() => toPromise(own));

    const leaf = vi.fn();

    const root = command({
      name: "program",
      subcommands: [command({ name: "leaf", action: () => toPromise(leaf) })],
      action: load,
    });

    await runDefinition(root, "leaf");

    expect(leaf).toHaveBeenCalledOnce();
    expect(load).not.toHaveBeenCalled();

    await runDefinition(root);

    expect(load).toHaveBeenCalledOnce();
    expect(own).toHaveBeenCalledWith();
  });

  test("loads a command's options once before it parses, and never for a sibling", async () => {
    const { action, load, run } = createLoadingProgram();

    await run("other");

    expect(load).not.toHaveBeenCalled();

    await run("leaf", "--extra");

    expect(load).toHaveBeenCalledOnce();

    expect(action).toHaveBeenLastCalledWith({ base: undefined, extra: true });
  });

  test.each([[["leaf", "--help"]], [["help", "leaf"]]])(
    "shows the loaded options in the help of %j",
    async (args) => {
      const { run } = createLoadingProgram();

      const { output } = await run(...args);

      expect(output).toContain("--extra");
    },
  );

  test("rejects an unknown command name in a help path", async () => {
    const { run } = createLoadingProgram();

    await expect(run("help", "nope")).rejects.toThrow(
      new CommandUsageError("unknown command 'nope'"),
    );
  });

  test("rejects an options loader resolving to a plain object", async () => {
    const leaf = command({
      name: "leaf",
      // @ts-expect-error a plain object is no option
      options: [() => toPromise({})],
      action: () => toPromise(() => {}),
    });

    const root = command({ name: "program", subcommands: [leaf] });

    await expect(runDefinition(root, "leaf")).rejects.toThrow(
      new TypeError(
        "The options of the leaf command load a value that is no option",
      ),
    );
  });
});
