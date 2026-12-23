import { stripVTControlCharacters } from "node:util";

import { afterEach, describe, expect, test, vi } from "vitest";

import {
  completionEntry,
  dataEntry,
  lineEntry,
  listEntry,
  styled,
  tableEntry,
  treeEntry,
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
  const { stdout } = captureStreams();

  printer.print(listEntry(["a", [styled("path", "b")]]), "log");

  expect(stripVTControlCharacters(stdout())).toBe(printed);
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
      const { stdout } = captureStreams();

      printer.print(entry as ReportEntry, "log");

      return stripVTControlCharacters(stdout());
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
    const { stdout } = captureStreams();

    densePrinter.print(entry, "log");

    expect(stdout()).toBe("a.json: Ada removed 12 files\n  do x\n");
  });

  test("styles its subject and mutes its detail in the rich printer", () => {
    vi.stubEnv("FORCE_COLOR", "1");
    vi.stubEnv("NO_COLOR", undefined);

    const { stdout } = captureStreams();

    createRichPrinter().print(entry, "log");

    expect(stdout()).toBe(
      "\n \u001B[36ma.json\u001B[39m: \u001B[35mAda\u001B[39m removed \u001B[2m12 files\u001B[22m\n   do x\n",
    );
  });

  test("keeps each fact a field of its own in the JSON printer", () => {
    const { stdout } = captureStreams();

    jsonPrinter.print(entry, "log");

    expect(JSON.parse(stdout())).toStrictEqual({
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

    expect(
      stdout()
        .split("\n")
        .map((line) => {
          return line && JSON.parse(line);
        }),
    ).toStrictEqual([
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
      "",
    ]);

    expect(
      stderr()
        .split("\n")
        .map((line) => {
          return line && JSON.parse(line);
        }),
    ).toStrictEqual([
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
      "",
    ]);
  });
});

describe("jsonPrinter fields", () => {
  test("prints each field but those for people as a child node", () => {
    const { stdout } = captureStreams();

    jsonPrinter.print(treeEntry([fieldNodes[1]]), "log");

    expect(JSON.parse(stdout())).toStrictEqual({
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

    const { stdout } = captureStreams();

    createRichPrinter().print(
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
      "log",
    );

    expect(stripVTControlCharacters(stdout())).toBe(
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
    const { stdout } = captureStreams();

    createRichPrinter().print(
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
      "log",
    );

    expect(stripVTControlCharacters(stdout())).toBe(
      ["", " plain", " machine", " empty", " last", ""].join("\n"),
    );
  });

  test("prints a data entry's entries for people, a heading's tag as its badge and a body's text after its fields, trunked toward children", () => {
    stubTerminal(40);

    const { stdout } = captureStreams();

    createRichPrinter().print(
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
      "log",
    );

    expect(stripVTControlCharacters(stdout())).toBe(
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
    vi.stubEnv("FORCE_COLOR", "1");
    vi.stubEnv("NO_COLOR", undefined);

    const { stdout } = captureStreams();

    createRichPrinter().print(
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
      "log",
    );

    expect(stdout()).toBe(
      "\n \u001B[1m\u001B[100m\u001B[97m T-1 \u001B[39m\u001B[49m\u001B[22m \u001B[1mTitle\u001B[22m\n \u001B[2m \u001B[22m  \u001B[2mwhy\u001B[22m  a \u001B[36mb\u001B[39m\n",
    );
  });

  test("prints a time relative then dated in the system timezone, its time of day only within a day", () => {
    vi.stubEnv("NO_COLOR", "1");
    vi.stubEnv("FORCE_COLOR", undefined);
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
    vi.stubEnv("FORCE_COLOR", "1");
    vi.stubEnv("NO_COLOR", undefined);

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
    vi.stubEnv("NO_COLOR", "1");
    vi.stubEnv("FORCE_COLOR", undefined);

    const { stderr } = captureStreams();

    createRichPrinter().print(lineEntry([styled("path", "a.ts")]), "warn");

    expect(stderr()).toBe("\n ⚠ a.ts\n");
  });

  test("branches every tree level, headings and tags aligned with their children", () => {
    vi.stubEnv("NO_COLOR", "1");
    vi.stubEnv("FORCE_COLOR", undefined);

    const { stdout } = captureStreams();

    createRichPrinter().print(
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
      "log",
    );

    expect(stripVTControlCharacters(stdout())).toBe(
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
    vi.stubEnv("NO_COLOR", "1");
    vi.stubEnv("FORCE_COLOR", undefined);

    const { stdout } = captureStreams();

    createRichPrinter().print(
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
      "log",
    );

    expect(stdout()).toBe(
      ["", " root", " ├ a", " │ └ b", " └ c", ""].join("\n"),
    );
  });

  test("paints titles and tree headings as badges and closes the output with a blank line", () => {
    vi.stubEnv("FORCE_COLOR", "1");
    vi.stubEnv("NO_COLOR", undefined);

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
