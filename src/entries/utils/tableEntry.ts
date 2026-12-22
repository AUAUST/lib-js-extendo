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
  return {
    kind: "table",
    ...defined({ title }),
    columns,
    rows,
  };
}
