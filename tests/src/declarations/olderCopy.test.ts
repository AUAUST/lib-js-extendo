import {
  argument,
  command,
  commandMount,
  commandSource,
  CommandUsageError,
  defer,
  forwardingCommand,
  getReporter,
  getRunContext,
  option,
  program,
} from "extendo-0.3.0";
import { defaultExtensions } from "extendo-0.3.0/extensions";
import { describe, expect, test } from "vitest";

import {
  command as currentCommand,
  program as currentProgram,
  type ExtensionDeclaration,
  type ProgramDeclaration,
} from "@auaust/extendo";
import { captureProgram } from "@auaust/extendo/testing";
import { join } from "@auaust/toolkit/array";
import { toPromise } from "@auaust/toolkit/async";

const greet = command({
  name: "greet",
  arguments: [argument({ name: "name" })],
  options: [
    option({ name: "loud", type: "boolean" }),
    option({
      name: "times",
      type: "string",
      parse(): string {
        throw new CommandUsageError("expected a number");
      },
    }),
  ],
  action: () => {
    return toPromise((name: string, { loud }: { loud?: unknown }) => {
      defer(() => {
        getRunContext().reporter.log("cleaned");
      });

      getReporter().log(`${name} ${String(loud)}`);
    });
  },
});

const written: unknown = program({
  root: command({
    name: "cli",
    subcommands: [
      commandMount({
        name: "greet",
        origin: "greet.ts",
        load: () => toPromise(greet),
      }),
      commandSource({
        label: "sourced",
        commands: () => {
          return toPromise([
            forwardingCommand({
              name: "forward",
              action: () => {
                return toPromise((args: readonly string[]) => {
                  getReporter().log(join(args, "|"));
                });
              },
            }),
          ]);
        },
      }),
    ],
  }),
});

const declared = written as ProgramDeclaration;

describe("a program declared with extendo 0.3.0, of the same protocol version", () => {
  const olderDefaults: unknown = defaultExtensions;
  const extensions = olderDefaults as readonly ExtensionDeclaration[];

  test.each([
    ["the default extensions", {}],
    ["the extensions of its own copy", { extensions }],
  ])("runs with %s", async (_, settings) => {
    const run = (...args: string[]) => captureProgram(declared, args, settings);

    await expect(
      run("greet", "Ada", "--loud", "--next", "greet", "Bo"),
    ).resolves.toMatchObject({
      exitCode: 0,
      output: expect.stringMatching(/Ada true\n[^]*Bo /u),
    });

    await expect(run("forward", "a", "--next")).resolves.toMatchObject({
      output: "a|--next\n",
    });

    await expect(run("greet", "Ada", "--times", "x")).resolves.toMatchObject({
      exitCode: 1,
      output: expect.stringMatching(/expected a number/u),
    });

    await expect(run("greet", "--help", "--verbose")).resolves.toMatchObject({
      exitCode: 0,
      output: expect.stringMatching(/--loud/u),
    });
  });

  test("mounts into a program of this copy", async () => {
    const { output } = await captureProgram(
      currentProgram({
        root: currentCommand({ name: "host", subcommands: [declared.root] }),
      }),
      ["cli", "greet", "Ada"],
    );

    expect(output).toContain("Ada");
  });
});
