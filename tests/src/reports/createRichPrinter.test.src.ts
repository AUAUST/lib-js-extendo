import { afterEach, describe, expect, test, vi } from "vitest";

import { split, trim } from "@auaust/toolkit/string";

import {
  completionEntry,
  dataEntry,
  lineEntry,
  styled,
  tableEntry,
  treeEntry,
} from "#reports";
import { createRichPrinter } from "#reports/adapters/createRichPrinter.ts";
import { fieldNodes } from "#tests/fixtures/fieldNodes.ts";
import { captureStreams } from "#tests/helpers/captureStreams.ts";
import { printPlain } from "#tests/helpers/printPlain.ts";
import { printWith } from "#tests/helpers/printWith.ts";
import { stubColors } from "#tests/helpers/stubColors.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("createRichPrinter", () => {
  test("lays out fields as an aligned body, content wrapped before reference, entries spaced apart", () => {
    stubTerminal(40);

    const printed = printPlain(
      createRichPrinter(),
      treeEntry(
        [
          {
            label: "backlog",
            heading: true,
            children: fieldNodes,
          },
        ],
        {
          compact: true,
        },
      ),
    );

    expect(printed).toBe(
      [
        "",
        "  backlog ",
        "  │",
        "  ├ BL-1  Title",
        "  │   --why text  reads code across a",
        "  │               line too long for the",
        "  │               terminal  repeatable",
        "  │   sites       a.ts:1",
        "  │               b.ts",
        "  │",
        "  └ BL-2  Other",
        "      want  y",
        "",
      ].join("\n"),
    );
  });

  test("spaces a node whose body prints nothing as one without a body", () => {
    const printed = printPlain(
      createRichPrinter(),
      treeEntry([
        {
          label: "plain",
          children: [],
        },
        {
          label: "machine",
          fields: [fieldNodes[0].fields[2]],
          children: [],
        },
        {
          label: "empty",
          fields: [
            {
              name: "sites",
              value: { items: [] },
              role: "reference",
            },
          ],
          children: [],
        },
        {
          label: "last",
          children: [],
        },
      ]),
    );

    expect(printed).toBe(
      ["", " plain", " machine", " empty", " last", ""].join("\n"),
    );
  });

  test("prints a data entry's entries for people, a heading's tag as its badge and a body's text after its fields, trunked toward children", () => {
    stubTerminal(40);

    const printed = printPlain(
      createRichPrinter(),
      dataEntry(null, [lineEntry("for agents")], {
        person: [
          treeEntry([
            {
              tag: "cmd",
              label: "Does things.",
              heading: true,
              text: [
                styled("command", "prog cmd"),
                " ",
                styled("muted", "[x]"),
              ],
              children: [
                {
                  label: "options",
                  heading: true,
                  fields: [
                    {
                      name: [styled("command", "--flag")],
                      value: "",
                      role: "content",
                      trailer: "repeatable",
                    },
                  ],
                  text: [
                    styled(
                      "muted",
                      "A note long enough to wrap under the fields.",
                    ),
                  ],
                  children: [],
                },
              ],
            },
          ]),
        ],
      }),
    );

    expect(printed).toBe(
      [
        "",
        "  cmd  Does things.",
        "  │",
        "  │ prog cmd [x]",
        "  │",
        "  └ options ",
        "      --flag  repeatable",
        "      A note long enough to wrap under",
        "      the fields.",
        "",
      ].join("\n"),
    );
  });

  test("paints code spans in content with the accent, titles bold and names dim", () => {
    stubColors(true);

    const printed = printWith(
      createRichPrinter(),
      treeEntry([
        {
          tag: "T-1",
          label: "Title",
          fields: [
            {
              name: "why",
              value: "a `b`",
              role: "content",
            },
          ],
          children: [],
        },
      ]),
    );

    expect(printed).toBe(
      "\n \u001B[1m\u001B[100m\u001B[97m T-1 \u001B[39m\u001B[49m\u001B[22m \u001B[1mTitle\u001B[22m\n \u001B[2m \u001B[22m  \u001B[2mwhy\u001B[22m  a \u001B[36mb\u001B[39m\n",
    );
  });

  test("prints a time relative then dated in the system timezone, its time of day only within a day", () => {
    stubColors(false);
    vi.stubEnv("TZ", "UTC");

    vi.useFakeTimers({
      toFake: ["Date"],
      now: Date.parse("2026-12-03T10:30:00Z"),
    });

    const { stdout } = captureStreams();

    const printer = createRichPrinter();

    printer.print(lineEntry([styled("time", "2026-11-22T00:00:00Z")]), "log");

    printer.print(lineEntry([styled("time", "2026-12-03T08:00:00Z")]), "log");

    expect(stdout()).toBe(
      "\n 11 days ago · 22 Nov 2026\n 2 hours ago · 3 Dec 2026, 08:00\n",
    );
  });

  test("colors semantic styles, insets lines and spaces blocks apart from lines", () => {
    stubColors(true);

    const { stdout } = captureStreams();

    const printer = createRichPrinter();

    printer.print(
      lineEntry([styled("success", "ok"), " ", styled("path", "a.ts")]),
      "log",
    );

    printer.print(lineEntry("plain"), "log");
    printer.print(completionEntry([styled("failure", "Failed")]), "complete");

    expect(stdout()).toBe(
      "\n \u001B[32mok\u001B[39m \u001B[36ma.ts\u001B[39m\n plain\n\n \u001B[31m✖\u001B[39m \u001B[31mFailed\u001B[39m\n",
    );
  });

  test("prints plain text without colors under NO_COLOR", () => {
    stubColors(false);

    const { stderr } = captureStreams();

    createRichPrinter().print(lineEntry([styled("path", "a.ts")]), "warn");

    expect(stderr()).toBe("\n ⚠ a.ts\n");
  });

  test("branches every tree level, headings and tags aligned with their children", () => {
    stubColors(false);

    const printed = printPlain(
      createRichPrinter(),
      treeEntry(
        [
          {
            label: "backlog",
            heading: true,
            children: [
              {
                label: "git",
                heading: true,
                children: [
                  {
                    tag: "BL-1",
                    label: "Title",
                    children: [{ label: "why: x", children: [] }],
                  },
                  {
                    label: "plain",
                    children: [],
                  },
                ],
              },
              {
                label: "vite",
                heading: true,
                children: [
                  {
                    tag: "BL-2",
                    label: "",
                    children: [],
                  },
                ],
              },
            ],
          },
        ],
        {
          compact: true,
        },
      ),
    );

    expect(printed).toBe(
      [
        "",
        "  backlog ",
        "  │",
        "  ├ git ",
        "  │ │",
        "  │ ├ BL-1  Title",
        "  │ │ └ why: x",
        "  │ └ plain",
        "  │",
        "  └ vite ",
        "    │",
        "    └ BL-2 ",
        "",
      ].join("\n"),
    );
  });

  test("deepens human trees two columns per level, without rules", () => {
    stubColors(false);

    const printed = printWith(
      createRichPrinter(),
      treeEntry([
        {
          label: "root",
          children: [
            {
              label: "a",
              children: [{ label: "b", children: [] }],
            },
            {
              label: "c",
              children: [],
            },
          ],
        },
      ]),
    );

    expect(printed).toBe(
      ["", " root", " ├ a", " │ └ b", " └ c", ""].join("\n"),
    );
  });

  test("paints titles and tree headings as badges and closes the output with a blank line", () => {
    stubColors(true);

    const { stdout } = captureStreams();

    const printer = createRichPrinter();

    printer.print(
      treeEntry([
        {
          label: "backlog",
          heading: true,
          children: [],
        },
      ]),
      "log",
    );

    printer.print(lineEntry("broken", { fix: "do x" }), "log");
    printer.finish();

    expect(stdout()).toBe(
      "\n \u001B[1m\u001B[44m\u001B[97m backlog \u001B[39m\u001B[49m\u001B[22m\n\n broken\n   do x\n\n",
    );
  });
});

test("the rich printer aligns a table's times as it words them", () => {
  const printed = printPlain(
    createRichPrinter(),
    tableEntry({
      columns: [{ align: "start" }, { align: "start" }],
      rows: [
        { cells: [[styled("time", "2020-01-01T00:00:00Z")], "|"] },
        { cells: ["abc", "|"] },
      ],
    }),
  );

  const [first = "", second = ""] = split(trim(printed), /\n ?/u);

  expect(first.indexOf("|")).toBe(second.indexOf("|"));
});

test("the rich printer wraps nothing in a terminal stating no size", () => {
  stubTerminal(0);

  const printed = printPlain(
    createRichPrinter(),
    treeEntry([
      {
        label: "a",
        text: "one two three",
        children: [],
      },
    ]),
  );

  expect(printed).toContain("one two three");
});
