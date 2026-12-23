import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * Text reported as it reads, between the `subject` it is about and the `detail`
 * qualifying it, with the `source` at fault and the `fix` resolving it.
 */
export interface LineEntry {
  readonly kind: "line";
  readonly text: ReportText;
  readonly subject?: string;
  readonly detail?: string;
  readonly source?: string;
  readonly fix?: ReportText;
}
