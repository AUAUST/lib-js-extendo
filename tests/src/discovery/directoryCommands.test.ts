import { describe, expect, onTestFinished, test, vi } from "vitest";

import { command } from "@auaust/extendo";
import { directorySource } from "@auaust/extendo/discovery";
import { fakeExecutables } from "@auaust/extendo/testing";
import { toPromise } from "@auaust/toolkit/async";

import { getFixture } from "#tests/helpers/getFixture.ts";
import { runSubcommands } from "#tests/helpers/runSubcommands.ts";

const scripts = directorySource({
  directories: [getFixture("programs/scripts"), getFixture("programs/missing")],
  entry: "index.ts",
  executable: "executable.ts",
});

describe("directory sources", () => {
  test("runs the program a subdirectory's entry default-exports, named after it", async () => {
    const { output, exitCode } = await runSubcommands([scripts], "greet");

    expect(output).toBe("greeted\n");
    expect(exitCode).toBe(0);
  });

  test("runs a subdirectory's executable as its own process with the rest of argv", async () => {
    const { exitCode } = await runSubcommands([scripts], "spawned", "3");

    expect(exitCode).toBe(3);
  });

  test("raises again the signal ending a subdirectory's executable, exiting with 1", async () => {
    const kill = vi.spyOn(process, "kill").mockReturnValue(true);

    onTestFinished(() => {
      kill.mockRestore();
    });

    const respond = vi.fn(() => {
      return { signal: "SIGTERM" } as const;
    });

    const { exitCode } = await fakeExecutables(respond, () => {
      return runSubcommands([scripts], "spawned", "3");
    });

    expect(respond).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        command: process.execPath,
        args: [getFixture("programs/scripts/spawned/executable.ts"), "3"],
      }),
    );

    expect(kill).toHaveBeenCalledExactlyOnceWith(process.pid, "SIGTERM");
    expect(exitCode).toBe(1);
  });

  test("passes --next to a subdirectory's executable as given", async () => {
    const respond = vi.fn(() => {
      return { exitCode: 0 };
    });

    const { output } = await fakeExecutables(respond, () => {
      return runSubcommands([scripts], "spawned", "0", "--next", "greet");
    });

    expect(respond).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        args: [
          getFixture("programs/scripts/spawned/executable.ts"),
          "0",
          "--next",
          "greet",
        ],
      }),
    );

    expect(output).not.toContain("greeted");
  });

  test("reports an entry default-exporting no program as a command error", async () => {
    const { output, exitCode } = await runSubcommands(
      [
        directorySource({
          directories: [getFixture("programs/invalid")],
          entry: "index.ts",
          executable: "executable.ts",
        }),
      ],
      "broken",
    );

    expect(output).toContain(
      "The 'broken' command of 'program' failed to load from",
    );

    expect(output).toContain("default-exports no program");
    expect(exitCode).toBe(1);
  });

  test("isolates an entry failing to load from every other command", async () => {
    const mixed = directorySource({
      directories: [
        getFixture("programs/invalid"),
        getFixture("programs/scripts"),
      ],
      entry: "index.ts",
      executable: "executable.ts",
    });

    const { output, exitCode } = await runSubcommands([mixed], "--help");

    expect(output).toContain("commands  greet, spawned, help");
    expect(output).toContain("default-exports no program");
    expect(exitCode).toBe(0);

    const rerun = await runSubcommands([mixed], "nope");

    expect(rerun.output).toMatch(
      /unknown command 'nope'\nThe 'broken' command of 'program' failed to load from .+\nCaused by: .+ default-exports no program/u,
    );

    expect(rerun.exitCode).toBe(1);
  });

  test("names a mount by its origin in a conflict", async () => {
    const { output } = await runSubcommands(
      [
        () => {
          return toPromise([
            command({
              name: "greet",
              action: () => {
                return toPromise(() => {});
              },
            }),
          ]);
        },
        scripts,
      ],
      "--help",
    );

    expect(output).toContain(
      `The 'greet' command in 'program' comes from both the loader at position 1 and ${getFixture("programs/scripts/greet/index.ts")}`,
    );
  });
});
