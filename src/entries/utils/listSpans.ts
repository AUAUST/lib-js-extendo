import { isString } from "@auaust/toolkit";

import type { ReportSpan, ReportText } from "#entries/types";

/**
 * The spans `text` joins, plain text being one.
 *
 * @pure
 */
export function listSpans(text: ReportText): readonly ReportSpan[] {
  return isString(text) ? [text] : text;
}
