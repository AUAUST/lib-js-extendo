import { isString } from "@auaust/toolkit";
import { split } from "@auaust/toolkit/string";

import { listSpans, styled, type ReportSpan, type ReportText } from "#entries";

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

    return split(span, /`([^`]+)`/u).flatMap((part, index): ReportSpan[] => {
      if (index % 2 === 1) {
        return [styled("command", part)];
      }

      return part === "" ? [] : [part];
    });
  });
}
