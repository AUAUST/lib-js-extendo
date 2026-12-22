import type { ReportEntry } from "#entries";
import type { ReportKind } from "#reports/types";

/**
 * Renders the stream of entries a run reports, each as it arrives with the
 * reporter method it came through, once the run's verbosity shows it.
 */
export interface Printer {
  /**
   * Renders `entry`, reported through `kind`; never filters it. One of a kind
   * added after the printer was written holds the `text` to print instead.
   */
  print(entry: ReportEntry, kind: ReportKind): void;
  /**
   * Ends the run's output, once it prints no more entries.
   */
  finish?(): void;
}
