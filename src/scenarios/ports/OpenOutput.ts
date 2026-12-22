import type { ReportEntry, Reporter, ReportKind } from "#reports";
import type { ScenarioPrinters } from "#scenarios/types";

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
   * A chained invocation's reporter, on this printer unless `printers`
   * binds the scenario.
   */
  fork(request: {
    printers?: ScenarioPrinters | undefined;
    readStart(): number;
  }): Promise<Reporter>;
  /**
   * Ends every printer opened, once the run prints no more.
   */
  finish(): void;
}
