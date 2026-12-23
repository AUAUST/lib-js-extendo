import type { Reporter } from "#reports";

/**
 * A reporter usable before the run's output opens.
 */
export interface PendingReporter {
  /**
   * Holds its reports until `settle`.
   */
  readonly reporter: Reporter;
  /**
   * Replays the reports held on `reporter`, then sends it every later one.
   */
  settle(reporter: Reporter): void;
  /**
   * Whether it holds a report.
   */
  isHolding(): boolean;
}
