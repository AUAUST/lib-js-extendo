import type { ReportEntry, Reporter, ReportKind } from "#reports";

/**
 * An output opened for one scenario, for the run's whole duration.
 */
export interface OpenOutput {
  /**
   * Reports to the scenario's printer what the run's verbosity shows.
   */
  readonly reporter: Reporter;
  /**
   * Prints `entry` as a report of `kind`, whatever the verbosity.
   */
  print(entry: ReportEntry, kind: ReportKind): void;
  /**
   * A chained invocation's reporter, on this printer.
   */
  fork(request: {
    /**
     * When the invocation started.
     */
    readStart(): number;
  }): Reporter;
  /**
   * Ends the scenario's printer, once the run prints no more.
   */
  finish(): void;
}
