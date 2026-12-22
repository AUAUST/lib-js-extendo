import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * Items reported one after another.
 */
export interface ListEntry {
  readonly kind: "list";
  readonly items: readonly ReportText[];
}
