import type { ReportEntry, ReportKind } from "#reports";

/**
 * A report a captured run printed.
 */
export interface CapturedReport {
  /**
   * The reporter method it came through.
   */
  readonly kind: ReportKind;
  readonly entry: ReportEntry;
  /**
   * The entry as plain, dense text.
   */
  readonly text: string;
}
