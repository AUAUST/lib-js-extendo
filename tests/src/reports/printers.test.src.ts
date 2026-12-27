import { stripVTControlCharacters } from "node:util";

import { afterEach, describe, expect, test, vi } from "vitest";

import { map } from "@auaust/toolkit/array";
import { split, trim, trimEnd } from "@auaust/toolkit/string";

import {
  completionEntry,
  dataEntry,
  lineEntry,
  listEntry,
  styled,
  tableEntry,
  treeEntry,
  type Printer,
  type ReportEntry,
} from "#reports";
import { createRichPrinter } from "#reports/adapters/createRichPrinter.ts";
import { densePrinter } from "#reports/adapters/densePrinter.ts";
import { jsonPrinter } from "#reports/adapters/jsonPrinter.ts";
import { captureStreams } from "#tests/helpers/captureStreams.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

const fieldNodes = [
  {
    tag: "BL-1",
    label: "Title",
    fields: [
      {
        name: "sites",
        value: { items: ["a.ts:1", "b.ts"] },
        role: "reference",
      },
      {
        name: [styled("command", "--why"), " ", styled("muted", "text")],
        value: "reads `code` across a line too long for the terminal",
        role: "content",
        trailer: "repeatable",
      },
      {
        name: "hidden",
        value: "x",
        role: "content",
        audience: "machine",
      },
    ],
    children: [],
  },
  {
    tag: "BL-2",
    label: "Other",
    fields: [
      {
        name: "want",
        value: "y",
        role: "content",
      },
    ],
    children: [],
  },
] as const;

function stubColors(colored: boolean) {
  vi.stubEnv("FORCE_COLOR", colored ? "1" : undefined);
  vi.stubEnv("NO_COLOR", colored ? undefined : "1");
}

function printWith(printer: Printer, entry: ReportEntry): string {
  const { stdout } = captureStreams();

  printer.print(entry, "log");

  return stdout();
}

function printPlain(printer: Printer, entry: ReportEntry): string {
  return stripVTControlCharacters(printWith(printer, entry));
}

function parseLines(printed: string): unknown[] {
  return map(split(trimEnd(printed), "\n"), (line) => JSON.parse(line));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

test.each([
  {
    name: "dense",
    printer: densePrinter,
    printed: "- a\n- b\n",
  },
  {
    name: "rich",
    printer: createRichPrinter(),
    printed: "\n - a\n - b\n",
  },
  {
    name: "JSON",
    printer: jsonPrinter,
    printed: '{"report":"log","kind":"list","items":["a","b"]}\n',
  },
])("the $name printer prints a list's items", ({ printer, printed }) => {
  expect(printPlain(printer, listEntry(["a", [styled("path", "b")]]))).toBe(
    printed,
  );
});

describe.each([
  {
    name: "dense",
    printer: densePrinter,
    printed: "3 of 8\n",
    unread: /^The program reported a gauge entry/u,
  },
  {
    name: "rich",
    printer: createRichPrinter(),
    printed: "\n 3 of 8\n",
    unread: /The program reported a gauge entry/u,
  },
  {
    name: "JSON",
    printer: jsonPrinter,
    printed: '{"report":"log","kind":"gauge","text":"3 of 8"}\n',
    unread: /"text":"The program reported a gauge entry/u,
  },
])(
  "the $name printer given a newer copy's reports",
  ({ printer, printed, unread }) => {
    function print(entry: object): string {
      return printPlain(printer, entry as ReportEntry);
    }

    test("prints the text of an entry whose kind it does not know", () => {
      const later = {
        kind: "gauge",
        text: [{ text: "3", style: "later" }, " of 8"],
      };

      expect(print(later)).toBe(printed);
    });

    test("names the kind of an entry holding no text", () => {
      expect(print({ kind: "gauge", done: 3 })).toMatch(unread);
    });
  },
);

describe("a line stating every fact", () => {
  const entry = lineEntry("removed", {
    subject: "Ada",
    detail: "12 files",
    source: "a.json",
    fix: "do x",
  });

  test("reads plain in the dense printer", () => {
    const printed = printWith(densePrinter, entry);

    expect(printed).toBe("a.json: Ada removed 12 files\n  do x\n");
  });

  test("styles its subject and mutes its detail in the rich printer", () => {
    stubColors(true);

    const printed = printWith(createRichPrinter(), entry);

    expect(printed).toBe(
      "\n \u001B[36ma.json\u001B[39m: \u001B[35mAda\u001B[39m removed \u001B[2m12 files\u001B[22m\n   do x\n",
    );
  });

  test("keeps each fact a field of its own in the JSON printer", () => {
    const printed = printWith(jsonPrinter, entry);

    expect(JSON.parse(printed)).toStrictEqual({
      report: "log",
      kind: "line",
      text: "removed",
      subject: "Ada",
      detail: "12 files",
      source: "a.json",
      fix: "do x",
    });
  });
});

describe("jsonPrinter", () => {
  test("prints null in the JSON printer for data JSON has no form for", () => {
    const printed = printWith(jsonPrinter, {
      kind: "data",
      value: vi.fn(),
      entries: [],
    });

    expect(printed).toBe("null\n");
  });

  test("prints a data entry as its value and other entries as their fields", () => {
    const { stdout, stderr } = captureStreams();

    jsonPrinter.print(
      dataEntry([{ file: "a.ts" }], [lineEntry("a.ts")]),
      "log",
    );

    jsonPrinter.print(
      lineEntry([styled("failure", "broken")], {
        source: "a.json",
        fix: "do x",
      }),
      "warn",
    );

    jsonPrinter.print(
      treeEntry([
        {
          label: "root",
          children: [{ label: [styled("path", "a")], children: [] }],
        },
      ]),
      "log",
    );

    jsonPrinter.print(
      tableEntry({ columns: [{ align: "start" }], rows: [{ cells: ["x"] }] }),
      "info",
    );

    jsonPrinter.print(completionEntry("Done", 12), "complete");

    expect(parseLines(stdout())).toStrictEqual([
      [
        {
          file: "a.ts",
        },
      ],
      {
        report: "log",
        kind: "tree",
        compact: false,
        nodes: [{ label: "root", children: [{ label: "a", children: [] }] }],
      },
      {
        report: "complete",
        kind: "completion",
        text: "Done",
        duration: 12,
      },
    ]);

    expect(parseLines(stderr())).toStrictEqual([
      {
        report: "warn",
        kind: "line",
        text: "broken",
        source: "a.json",
        fix: "do x",
      },
      {
        report: "info",
        kind: "table",
        columns: [{ align: "start" }],
        rows: [{ cells: ["x"] }],
      },
    ]);
  });

  test("prints each field but those for people as a child node", () => {
    const printed = printWith(jsonPrinter, treeEntry([fieldNodes[1]]));

    expect(JSON.parse(printed)).toStrictEqual({
      report: "log",
      kind: "tree",
      compact: false,
      nodes: [
        {
          label: "Other",
          children: [{ label: "want: y", children: [] }],
        },
      ],
    });
  });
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

describe("text wider than its character count", () => {
  const wide = tableEntry({
    columns: [{ align: "start" }, { align: "start" }],
    rows: [
      { cells: ["日本語", "|"] },
      { cells: ["abc", "|"] },
      { cells: ["\u001B[31mred\u001B[39m", "|"] },
      { cells: ["👩‍💻", "|"] },
      { cells: ["café", "|"] },
      { cells: ["한글".normalize("NFD"), "|"] },
    ],
  });

  test.each([
    { name: "dense", printer: densePrinter },
    { name: "rich", printer: createRichPrinter() },
  ])("aligns a table's columns with the $name printer", ({ printer }) => {
    const printed = printPlain(printer, wide);

    expect(split(trim(printed), /\n ?/u)).toEqual([
      "日本語  |",
      "abc     |",
      "red     |",
      "👩‍💻      |",
      "café    |",
      `${"한글".normalize("NFD")}    |`,
    ]);
  });

  test("aligns fields and wraps by terminal columns", () => {
    stubTerminal(20);

    const printed = printPlain(
      createRichPrinter(),
      treeEntry([
        {
          label: "",
          fields: [
            {
              name: "日本",
              value: "日本 日本 日本",
              role: "content",
            },
            {
              name: "abcd",
              value: "ab",
              role: "content",
            },
          ],
          children: [],
        },
      ]),
    );

    expect(printed).toContain("日本  日本 日本\n         日本\n   abcd  ab");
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
