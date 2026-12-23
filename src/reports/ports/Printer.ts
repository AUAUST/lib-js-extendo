import type { ProgressEntry, ReportEntry } from "#entries";
import type { ReportKind } from "#reports/types";

/**
 * Renders the stream of entries a run reports, each as it arrives with the
 * reporter method it came through, once the run's verbosity shows it.
 */
export interface Printer {
  /**
   * Renders `entry`, reported through `kind`; never filters it. One of a kind
   * added after the printer was written holds the `text` to print instead. A
   * progress comes once while only its count changes.
   */
  print(entry: ReportEntry, kind: ReportKind): void;
  /**
   * Shows `progress` in place of the last one until the next entry printed,
   * `null` or `finish`, for a run printing at the default verbosity; absent,
   * such a run shows none.
   */
  status?(progress: ProgressEntry | null): void;
  /**
   * Ends the run's output, once it prints no more entries; a progress arriving
   * later shows nothing.
   */
  finish?(): void;
}
