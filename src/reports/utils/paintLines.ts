import { repeat } from "@auaust/toolkit/string";

import { wrapReportText } from "#reports/utils/wrapReportText.ts";
import type { ReportSpan } from "#entries";
import type { EntryPainter } from "#reports/types";

export type TextPainter = Pick<EntryPainter, "text" | "mark" | "measure">;

export interface PaintedLine {
  readonly painted: string;
  readonly width: number;
}

/**
 * The lines of `spans` wrapped to `width` when given, `lead` opening the first
 * and the others aligned to it.
 *
 * @pure
 */
export function paintLines(
  spans: readonly ReportSpan[],
  width: number | undefined,
  lead: string,
  painter: TextPainter,
): PaintedLine[] {
  return wrapReportText(spans, painter.measure, width).map((line, index) => {
    return {
      painted: `${index === 0 ? painter.mark(lead) : repeat(" ", lead.length)}${painter.text(line)}`,
      width: lead.length + painter.measure(line),
    };
  });
}
