import { defined } from "@auaust/toolkit/object";

import type { CompletionEntry, ReportText } from "#entries/types";

/**
 * The completion line stating `text` as the command's outcome, with the run's
 * total `duration` in milliseconds when known.
 *
 * @pure
 */
export function completionEntry(
  text: ReportText,
  duration?: number,
): CompletionEntry {
  return {
    kind: "completion",
    text,
    ...defined({ duration }),
  };
}
