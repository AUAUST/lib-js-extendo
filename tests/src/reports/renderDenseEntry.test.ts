import { expect, test } from "vitest";

import {
  completionEntry,
  dataEntry,
  lineEntry,
  renderDenseEntry,
  styled,
  tableEntry,
  treeEntry,
} from "@auaust/extendo/reports";
import { from } from "@auaust/toolkit/array";
import { repeat } from "@auaust/toolkit/string";

const nodes = [
  {
    label: "root",
    heading: true,
    children: [
      {
        label: "a",
        children: [
          {
            tag: "T-1",
            label: "a1",
            children: [],
          },
        ],
      },
      {
        label: [styled("path", "b")],
        children: [],
      },
    ],
  },
];

test("draws every level of a tree with ruled branches", () => {
  expect(renderDenseEntry(treeEntry(nodes))).toEqual([
    "root:",
    "├─ a",
    "│  └─ T-1 a1",
    "└─ b",
  ]);
});

test("alternates branched and indented levels in a compact tree", () => {
  expect(renderDenseEntry(treeEntry(nodes, { compact: true }))).toEqual([
    "root:",
    "├ a",
    "│ T-1 a1",
    "└ b",
  ]);
});

test("prints fields as child nodes before the children, leaving out those for people", () => {
  expect(
    renderDenseEntry(
      treeEntry([
        {
          tag: "T-1",
          label: "a",
          fields: [
            {
              name: "sites",
              value: { items: ["a.ts:1", "a.ts:2"] },
              role: "reference",
            },
            {
              name: "sites",
              value: { items: ["a.ts:1, 2"] },
              role: "reference",
              audience: "person",
            },
            {
              name: [styled("command", "--why")],
              value: "context",
              role: "content",
              trailer: "repeatable",
            },
          ],
          children: [
            {
              label: "child",
              children: [],
            },
          ],
        },
      ]),
    ),
  ).toEqual([
    "T-1 a",
    "├─ sites:",
    "│  ├─ a.ts:1",
    "│  └─ a.ts:2",
    "├─ --why: context (repeatable)",
    "└─ child",
  ]);
});

test("prints a node's text as a child node after its fields, and a data entry's entries for agents rather than those for people", () => {
  expect(
    renderDenseEntry(
      dataEntry(
        null,
        [
          treeEntry([
            {
              label: "a",
              fields: [
                {
                  name: "why",
                  value: "x",
                  role: "content",
                },
              ],
              text: "note",
              children: [
                {
                  label: "child",
                  children: [],
                },
              ],
            },
          ]),
        ],
        {
          person: [lineEntry("for people")],
        },
      ),
    ),
  ).toEqual(["a", "├─ why: x", "├─ note", "└─ child"]);
});

test("closes a completion line with the run's total time", () => {
  expect(renderDenseEntry(completionEntry("Done", 2345))).toEqual([
    "Done (2.35s)",
  ]);
});

test("renders nothing for a table without rows", () => {
  expect(
    renderDenseEntry(tableEntry({ columns: [{ align: "start" }], rows: [] })),
  ).toEqual([]);
});

test("renders a table of any number of rows, each cell on one line", () => {
  const rows = from({ length: 200_000 }, () => {
    return { cells: ["one\ntwo", [styled("path", "a\nb")]] };
  });

  const lines = renderDenseEntry(
    tableEntry({ columns: [{ align: "start" }, { align: "start" }], rows }),
  );

  expect(lines).toHaveLength(rows.length);
  expect(lines[0]).toBe("one two  a b");
});

test("refuses a table row holding more cells than columns", () => {
  expect(() => {
    return tableEntry({
      columns: [{ align: "start" }],
      rows: [{ cells: ["a"] }, { cells: ["a", "b"] }],
    });
  }).toThrow("The table's row at position 2 holds 2 cells for 1 columns");
});

test("prints a cell's lines on one, however many spaces it holds", () => {
  const spaces = repeat(" ", 200_000);

  expect(
    renderDenseEntry(
      tableEntry({
        columns: [{ align: "start" }],
        rows: [{ cells: [`a \n\n  b${spaces}c`] }],
      }),
    ),
  ).toEqual([`a b${spaces}c`]);
});
