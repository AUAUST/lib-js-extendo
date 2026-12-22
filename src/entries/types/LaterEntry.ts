import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * What every entry of a kind added after `0.1.0` holds: the `text` a copy of the
 * library released before that kind prints instead.
 */
export interface LaterEntry {
  readonly kind: string;
  readonly text: ReportText;
}
