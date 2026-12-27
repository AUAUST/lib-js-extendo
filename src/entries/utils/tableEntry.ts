import { findIndex } from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";

import type {
  ReportText,
  TableColumn,
  TableEntry,
  TableRow,
} from "#entries/types";

/**
 * A table entry, its cells aligned in columns.
 *
 * @throws {TypeError} When a row holds more cells than there are columns.
 * @pure
 */
export function tableEntry({
  title,
  columns,
  rows,
}: {
  /**
   * The text printed above the table.
   */
  title?: ReportText;
  /**
   * How each column aligns its cells, in order.
   */
  columns: readonly TableColumn[];
  /**
   * The rows, each holding one cell per column.
   */
  rows: readonly TableRow[];
}): TableEntry {
  const overflowing = findIndex(rows, ({ cells }) => {
    return cells.length > columns.length;
  });

  if (overflowing !== -1) {
    throw new TypeError(
      `The table's row at position ${overflowing + 1} holds ${rows[overflowing]?.cells.length} cells for ${columns.length} columns`,
    );
  }

  return {
    kind: "table",
    ...defined({ title }),
    columns,
    rows,
  };
}
