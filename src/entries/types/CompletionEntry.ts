import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * The command's one-line outcome, with the run's total time in milliseconds
 * once its run reports it.
 */
export interface CompletionEntry {
  readonly kind: "completion";
  readonly text: ReportText;
  readonly duration?: number;
}
