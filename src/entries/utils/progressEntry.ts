import { defined } from "@auaust/toolkit/object";

import type { ProgressCount, ProgressEntry, ReportText } from "#entries/types";

/**
 * The progress stating `text` as what a run is doing, `settled` of `total`
 * units in when known.
 *
 * @pure
 */
export function progressEntry(
  text: ReportText,
  { settled, total }: ProgressCount = {},
): ProgressEntry {
  return {
    kind: "progress",
    text,
    ...defined({ settled, total }),
  };
}
