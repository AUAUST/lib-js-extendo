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
  type ReportEntry,
} from "#reports";
import { createRichPrinter } from "#reports/adapters/createRichPrinter.ts";
import { densePrinter } from "#reports/adapters/densePrinter.ts";
import { jsonPrinter } from "#reports/adapters/jsonPrinter.ts";
import { fieldNodes } from "#tests/fixtures/fieldNodes.ts";
import { captureStreams } from "#tests/helpers/captureStreams.ts";
import { printPlain } from "#tests/helpers/printPlain.ts";
import { printWith } from "#tests/helpers/printWith.ts";
import { stubColors } from "#tests/helpers/stubColors.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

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
          tag: "BL-2",
          label: "Other",
          children: [{ label: "want: y", children: [] }],
        },
      ],
    });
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

  test("breaks text written without spaces at the terminal's width, keeping punctuation beside its character", () => {
    stubTerminal(13);

    const printed = printPlain(
      createRichPrinter(),
      treeEntry([
        {
          label: "",
          text: "日本語の文章、「折り返す」。 a/long/path",
          children: [],
        },
      ]),
    );

    expect(printed).toContain(
      "   日本語の文\n   章、「折り\n   返す」。\n   a/long/path",
    );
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
