import type { PerformanceEntry } from "node:perf_hooks";

import type { ReportEntry, ReportKind } from "#reports";

/**
 * What an extension reads of an ended run.
 */
export interface WrapRequest {
  /**
   * The run's startup, then the marks and measures recorded since, its
   * phases' included.
   */
  readonly phases: readonly PerformanceEntry[];
  /**
   * Whether the run failed, by an error or its exit code.
   */
  readonly failed: boolean;
  /**
   * Prints `entry` as a report of `kind`, at any verbosity but `silent`.
   */
  print(entry: ReportEntry, kind: ReportKind): void;
}
