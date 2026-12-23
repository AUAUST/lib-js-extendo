import { defined } from "@auaust/toolkit/object";

import type { LineEntry, ReportData, ReportText } from "#entries/types";

/**
 * A line reporting `text` with the facts its data states.
 *
 * @pure
 */
export function lineEntry(
  text: ReportText,
  { subject, detail, source, fix }: ReportData = {},
): LineEntry {
  return {
    kind: "line",
    text,
    ...defined({
      subject,
      detail,
      source,
      fix,
    }),
  };
}
