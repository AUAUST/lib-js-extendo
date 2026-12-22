import { isString } from "@auaust/toolkit";
import { join } from "@auaust/toolkit/array";

import { listSpans } from "#entries/utils/listSpans.ts";
import type { ReportSpan, ReportText } from "#entries/types";

/**
 * The text `texts` read joined by `separator`: plain when all of them are.
 *
 * @pure
 */
export function joinReportText(
  texts: readonly ReportText[],
  separator: string,
): ReportText {
  if (texts.every(isString)) {
    return join(texts, separator);
  }

  return texts.flatMap((text, index): readonly ReportSpan[] => {
    const spans = listSpans(text);

    return index === 0 ? spans : [separator, ...spans];
  });
}
