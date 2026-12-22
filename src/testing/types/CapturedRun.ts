import type { CapturedReport } from "#testing/types/CapturedReport.ts";

/**
 * What a captured run reported and how it ended.
 */
export interface CapturedRun {
  /**
   * The reports the run's verbosity shows, its failure's included, in order.
   */
  readonly reports: readonly CapturedReport[];
  /**
   * The text of the reports and what the run wrote to stdout and stderr
   * itself, in order.
   */
  readonly output: string;
  /**
   * The code a process running nothing else would exit with.
   */
  readonly exitCode: number;
  /**
   * What the run first threw, a usage error included, when it threw unaborted.
   */
  readonly failure: unknown;
}
