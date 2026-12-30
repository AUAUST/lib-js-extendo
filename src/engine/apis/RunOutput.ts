import type { ReportEntry, Reporter, ReportKind } from "#reports";
import type { OpenOutput, Output } from "#scenarios";

/**
 * Where a run prints, usable before its scenario resolves.
 */
export interface RunOutput {
  /**
   * Holds its reports until the output opens.
   */
  readonly reporter: Reporter;
  /**
   * Opens the output for the scenario named, else the detected one, replaying
   * the reports held; the run's completion leaves out `waited`, the milliseconds
   * it spent redirecting.
   */
  open(
    request?: Pick<Parameters<Output["open"]>[0], "scenario"> & {
      readonly waited?: number;
    },
  ): Promise<OpenOutput>;
  /**
   * Opens the output for the detected scenario unless it opened already.
   */
  ensureOpen(): Promise<void>;
  /**
   * Prints `entry` as a report of `kind` at any verbosity but `silent`, once open.
   */
  print(entry: ReportEntry, kind: ReportKind): void;
  /**
   * Ends the output once, when it opened, opening it first for reports still held.
   */
  finish(): Promise<void>;
  /**
   * Ends the output once, when it opened, dropping the reports still held.
   */
  finishAtOnce(): void;
}
