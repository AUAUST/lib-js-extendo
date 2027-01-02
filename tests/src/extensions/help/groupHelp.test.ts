import { describe, expect, test, vi } from "vitest";

import {
  argument,
  command,
  option,
  program,
  type CommandPath,
  type ProgramDeclaration,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { at } from "@auaust/toolkit/array";

import { printHelp } from "#tests/helpers/printHelp.ts";
import { printHumanHelp } from "#tests/helpers/printHumanHelp.ts";
import { printScenarioHelp } from "#tests/helpers/printScenarioHelp.ts";

describe("help at a group holding groups", () => {
  function createNested(): ProgramDeclaration {
    const shared = command({
      name: "shared",
      arguments: [argument({ name: "target" })],
      options: [
        option({ name: "both", type: "boolean" }),
        (path: CommandPath) => {
          return [
            option({
              name: at(path, -2) === "inner" ? "nested" : "near",
              type: "boolean",
            }),
          ];
        },
      ],
      action: vi.fn(),
    });

    const inner = command({
      name: "inner",
      options: [option({ name: "third", type: "boolean" })],
      subcommands: [
        shared,
        command({
          name: "leaf",
          aliases: ["l"],
          description: "Turn a leaf.",
          arguments: [argument({ name: "page" })],
          options: [
            option({
              name: "fourth",
              type: "boolean",
              conflicts: ["quiet"],
            }),
          ],
          annotations: [
            helpNotes({ consider: "In autumn.", after: "Leaves fall." }),
          ],
          action: vi.fn(),
        }),
      ],
    });

    return program({
      root: command({
        name: "tools",
        subcommands: [
          command({
            name: "outer",
            options: [option({ name: "first", type: "boolean" })],
            annotations: [helpNotes({ after: "Outer notes." })],
            subcommands: [
              command({
                name: "middle",
                options: [option({ name: "second", type: "boolean" })],
                subcommands: [inner],
              }),
              shared,
            ],
          }),
        ],
      }),
    });
  }

  test("prints its direct commands in full, every deeper one in overview, then the names of the run options", async () => {
    const help = await printHelp(createNested(), ["outer", "--help"]);

    expect(help.replaceAll(/ +$/gmu, "")).toBe(
      [
        "outer <command> [options]",
        "  --first",
        "  commands  middle, shared",
        "            Outer notes.",
        "outer middle <command> [options]",
        "  --second",
        "  commands  inner",
        "outer middle inner shared, outer shared <target> [options]",
        "  <target>",
        "  --both",
        "  outer middle inner shared:",
        "    --nested",
        "  outer shared:",
        "    --near",
        "Deeper commands in overview, options left out; full contract: tools <group path> --help",
        "outer middle inner <command> [options]",
        "outer middle inner leaf <page> [options]  Turn a leaf.",
        "  consider  In autumn.",
        "Run options: --silent --quiet --verbose --debug --output --timings --plumbing --help --next (apply to the whole run; full contract: tools --help)",
        "",
      ].join("\n"),
    );
  });

  test("prints every parameter at a group without subgroups", async () => {
    const help = await printHelp(createNested(), [
      "outer",
      "middle",
      "inner",
      "--help",
    ]);

    expect(help).toMatch(/^ {2}--fourth +\(conflicts: --quiet\)$/mu);
    expect(help).toContain("--both");
    expect(help).toContain("Leaves fall.");
    expect(help).not.toContain("Deeper commands");
  });

  test("names no option of the overview in the conflicts of a run option", async () => {
    const help = await printHelp(createNested(), ["--help"]);

    expect(help).toMatch(/^ {2}--quiet .*--debug\)$/mu);
    expect(help).not.toContain("--fourth");
  });

  test("states no conflict of a run option for a direct command sharing the name of a deeper option", async () => {
    function watching(name: string, conflicts: readonly string[]) {
      return command({
        name,
        options: [
          option({
            name: "watch",
            type: "boolean",
            conflicts,
          }),
        ],
        action: vi.fn(),
      });
    }

    const help = await printHelp(
      program({
        root: command({
          name: "tools",
          subcommands: [
            watching("near", []),
            command({
              name: "group",
              subcommands: [watching("far", ["quiet"])],
            }),
          ],
        }),
      }),
      ["--help"],
    );

    expect(help).toMatch(/^ {2}--quiet .*--debug\)$/mu);
    expect(help).toMatch(/^ {2}--watch$/mu);
  });

  test("prints a person the same overview, under one heading", async () => {
    const help = await printHumanHelp(createNested(), "outer", "--help");

    expect(help).toMatch(/--both/u);
    expect(help).toMatch(/deeper commands/u);
    expect(help).toMatch(/tools outer middle inner leaf <page> \[options\]/u);
    expect(help).toMatch(/consider: In autumn\./u);
    expect(help).not.toMatch(/--third|--fourth|Leaves fall/u);
  });

  test("prints machines every parameter", async () => {
    const {
      listings,
    } = JSON.parse(await printScenarioHelp(createNested(), "json", "--help"));

    expect(JSON.stringify(listings)).toMatch(
      /--first.*--second.*--third.*--both.*--fourth.*Leaves fall/u,
    );
  });
});
