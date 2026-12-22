import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * A heading for the entries following it.
 */
export interface TitleEntry {
  readonly kind: "title";
  readonly text: ReportText;
}
