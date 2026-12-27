import type { PerformanceEntry } from "node:perf_hooks";

import { findLast, toSorted } from "@auaust/toolkit/array";

import { phaseSeparator } from "#engine/constants";
import {
  formatDuration,
  tableEntry,
  type TableEntry,
  type TableRow,
} from "#entries";

function findParent(
  entry: PerformanceEntry,
  entries: readonly PerformanceEntry[],
): PerformanceEntry | undefined {
  const { name } = entry;

  for (
    let end = name.lastIndexOf(phaseSeparator);
    end > 0;
    end = name.lastIndexOf(phaseSeparator, end - 1)
  ) {
    const prefix = name.slice(0, end);

    const parent = findLast(entries, (other) => {
      return (
        other !== entry &&
        other.name === prefix &&
        other.startTime <= entry.startTime
      );
    });

    if (parent !== undefined) {
      return parent;
    }
  }
}

/**
 * A run's marks and measures as a table, in start order, each named
 * `<parent>:<name>` nested under the latest `<parent>` started before it.
 *
 * @confined
 */
export function timingsEntry(entries: readonly PerformanceEntry[]): TableEntry {
  const sorted = toSorted(entries, (first, second) => {
    return first.startTime - second.startTime;
  });

  const children = Map.groupBy(sorted, (entry) => {
    return findParent(entry, sorted);
  });

  const rows: TableRow[] = [];

  function addRows(parent: PerformanceEntry | undefined, depth: number) {
    for (const entry of children.get(parent) ?? []) {
      rows.push({
        cells: [
          parent === undefined
            ? entry.name
            : entry.name.slice(parent.name.length + phaseSeparator.length),
          entry.entryType === "mark" ? "" : formatDuration(entry.duration),
          `at ${formatDuration(entry.startTime)}`,
        ],
        depth,
      });

      addRows(entry, depth + 1);
    }
  }

  addRows(undefined, 0);

  return tableEntry({
    title: "Timings",
    columns: [{ align: "start" }, { align: "end" }, { align: "end" }],
    rows,
  });
}
