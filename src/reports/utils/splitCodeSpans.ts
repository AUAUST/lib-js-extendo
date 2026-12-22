import { isString } from "@auaust/toolkit";

import { styled, type ReportSpan, type ReportText } from "#entries";
import { listSpans } from "#reports/utils/listSpans.ts";

/**
 * The spans of `text`, each backtick span of its plain spans turned into a
 * `command` span without its backticks.
 *
 * @pure
 */
export function splitCodeSpans(text: ReportText): ReportSpan[] {
  return listSpans(text).flatMap((span) => {
    if (!isString(span)) {
      return [span];
    }

    return span.split(/`([^`]+)`/u).flatMap((part, index): ReportSpan[] => {
      if (index % 2 === 1) {
        return [styled("command", part)];
      }

      return part === "" ? [] : [part];
    });
  });
}
