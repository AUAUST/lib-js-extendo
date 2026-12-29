import { isString } from "@auaust/toolkit";
import { filter, join, last, map } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";
import {
  repeat,
  split,
  trim,
  trimEnd,
  trimStart,
} from "@auaust/toolkit/string";

import { listSpans, type ReportText, type TableEntry } from "#entries";
import { indent } from "#reports/constants";
import type { EntryPainter } from "#reports/types";

/**
 * `text` on one line, a space standing for its line breaks and what
 * surrounds them.
 *
 * @pure
 */
function joinLines(text: string): string {
  const [first = "", ...others] = split(text, "\n");
  const lastLine = last(others);

  const middle = map(others.slice(0, -1), (line) => trim(line));

  return lastLine === undefined
    ? first
    : join(
        [
          trimEnd(first),
          ...filter(middle, (line) => line !== ""),
          trimStart(lastLine),
        ],
        " ",
      );
}

function flattenLines(text: ReportText): ReportText {
  return listSpans(text).map((span) => {
    return isString(span)
      ? joinLines(span)
      : { ...span, text: joinLines(span.text) };
  });
}

/**
 * The lines of a table, its columns aligned below its title.
 *
 * @pure
 */
export function renderTable(
  { title, columns, rows }: TableEntry,
  painter: EntryPainter,
): string[] {
  const cells = map(rows, ({ cells: row, depth = 0 }) => {
    return map(row, flattenLines).map((cell, column) => {
      const lead = column === 0 ? repeat(indent, depth) : "";

      return {
        width: lead.length + painter.measure(cell),
        painted: `${lead}${painter.text(cell)}`,
      };
    });
  });

  const widths = map(columns, (_column, index) => {
    return cells.reduce((widest, row) => {
      return max(widest, row[index]?.width ?? 0);
    }, 0);
  });

  const prefix = title === undefined ? "" : indent;

  const lines = map(cells, (row) => {
    const padded = map(row, ({ width, painted }, index) => {
      const padding = repeat(" ", (widths[index] ?? 0) - width);

      return columns[index]?.align === "end"
        ? `${padding}${painted}`
        : `${painted}${padding}`;
    });

    return trimEnd(`${prefix}${join(padded, indent)}`);
  });

  return title === undefined ? lines : [painter.heading(title), ...lines];
}
