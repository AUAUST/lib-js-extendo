import { describe, expect, test, vi } from "vitest";

import { command, forwardingCommand, program } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { toPromise } from "@auaust/toolkit/async";
import { split } from "@auaust/toolkit/string";

import { printHelp } from "#tests/helpers/printHelp.ts";
import { printHumanHelp } from "#tests/helpers/printHumanHelp.ts";

describe("help notes", () => {
  test("states when to consider a command", async () => {
    const declared = program({
      root: command({
        name: "tools",
        subcommands: [
          command({
            name: "build",
            annotations: [helpNotes({ consider: "Before releasing." })],
            action: vi.fn(),
          }),
        ],
      }),
    });

    expect(await printHelp(declared, ["build", "--help"])).toMatch(
      /^build\n {2}consider +Before releasing\.$/mu,
    );
  });

  test("keeps the lines, blank lines and lists of notes, on a command that forwards too", async () => {
    const after = [
      "Reads the notes.",
      "",
      "- first",
      "  - nested, holding enough words to wrap at sixty columns",
      "- last",
    ].join("\n");

    const annotations = [
      helpNotes({ consider: "Before releasing.\nNever after.", after }),
    ];

    const declared = program({
      root: command({
        name: "tools",
        subcommands: [
          command({
            name: "build",
            annotations,
            action: vi.fn(),
          }),
          forwardingCommand({
            name: "pass",
            annotations,
            action: () => {
              return toPromise(vi.fn<() => void>());
            },
          }),
        ],
      }),
    });

    const lines = [
      "  consider  Before releasing.",
      "            Never after.",
      "            Reads the notes.",
      "",
      "            - first",
      "              - nested, holding enough words to wrap at sixty columns",
      "            - last",
    ].join("\n");

    const help = await printHelp(declared, ["--help"]);

    expect(help).toContain(`\nbuild\n${lines}\n`);
    expect(help).toMatch(/^pass .*\n {2}consider/mu);
    expect(split(help, lines)).toHaveLength(3);

    const human = await printHumanHelp(declared, "build", "--help");

    expect(human.replaceAll(/ +$/gmu, "")).toContain(
      [
        "  │ consider: Before releasing.",
        "  │ Never after.",
        "  │",
        "  ├ notes",
        "  │   Reads the notes.",
        "  │",
        "  │   - first",
        "  │     - nested, holding enough words to wrap at sixty",
        "  │     columns",
        "  │   - last",
      ].join("\n"),
    );
  });
});
