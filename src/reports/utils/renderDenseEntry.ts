import { measureColumns } from "#reports/utils/measureColumns.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import { renderEntry } from "#reports/utils/renderEntry.ts";
import type { ReportEntry } from "#entries";
import type { EntryPainter } from "#reports/types";

const plain: EntryPainter = {
  text: readReportText,
  heading: readReportText,
  group: (text) => `${readReportText(text)}:`,
  item: readReportText,
  tag: (tag) => tag,
  mark: (mark) => mark,
  measure: (text) => measureColumns(readReportText(text)),
  spaced: false,
  audience: "machine",
};

/**
 * The lines `entry` prints as plain, dense text, styles dropped: nothing for an
 * entry holding no item, row or node.
 *
 * @pure
 */
export function renderDenseEntry(entry: ReportEntry): string[] {
  return renderEntry(entry, plain);
}
