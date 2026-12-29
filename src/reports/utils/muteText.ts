import { isString } from "@auaust/toolkit";

import { listSpans, styled, type ReportSpan, type ReportText } from "#entries";

/**
 * `reported` with its unstyled spans muted.
 *
 * @pure
 */
export function muteText(reported: ReportText): ReportSpan[] {
  return listSpans(reported).map((span) => {
    return isString(span) ? styled("muted", span) : span;
  });
}
