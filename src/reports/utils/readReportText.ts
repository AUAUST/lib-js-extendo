import { isString } from "@auaust/toolkit";
import { join, map } from "@auaust/toolkit/array";

import type { ReportText } from "#entries";

/**
 * The plain text `text` reads, its styles dropped.
 *
 * @pure
 */
export function readReportText(text: ReportText): string {
  return isString(text)
    ? text
    : join(
        map(text, (span) => {
          return isString(span) ? span : span.text;
        }),
        "",
      );
}
