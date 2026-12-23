import type { ProgressCount } from "#entries/types/ProgressCount.ts";
import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * What a run is doing at the moment, worth knowing only while waiting on it.
 */
export interface ProgressEntry extends ProgressCount {
  readonly kind: "progress";
  readonly text: ReportText;
}
