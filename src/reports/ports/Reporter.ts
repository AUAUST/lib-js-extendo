import type { ProgressCount, Report, ReportData, ReportText } from "#entries";

/**
 * Reports a run's output: text as a line its `data` details, or an entry.
 */
export interface Reporter {
  /**
   * Reports a failure.
   */
  error(text: ReportText, data?: ReportData): void;
  /**
   * Reports `report`, an entry or text, as a failure.
   */
  error(report: Report): void;
  /**
   * Reports a problem that does not fail the run.
   */
  warn(text: ReportText, data?: ReportData): void;
  /**
   * Reports `report`, an entry or text, as a problem that does not fail the run.
   */
  warn(report: Report): void;
  /**
   * Reports a per-item detail a run can skip reading, worth keeping once it ends.
   */
  info(text: ReportText, data?: ReportData): void;
  /**
   * Reports `report`, an entry or text, as a per-item detail.
   */
  info(report: Report): void;
  /**
   * Reports the command's result or an instruction the user must act on.
   */
  log(text: ReportText, data?: ReportData): void;
  /**
   * Reports `report`, an entry or text, as the command's result.
   */
  log(report: Report): void;
  /**
   * Reports a fact that helps understanding a run, such as a stack trace.
   */
  debug(text: ReportText, data?: ReportData): void;
  /**
   * Reports `report`, an entry or text, as a fact that helps understanding a run.
   */
  debug(report: Report): void;
  /**
   * Reports the command's one-line outcome.
   */
  complete(text: ReportText): void;
  /**
   * States the run's whole current progress, replacing the last: what it is doing,
   * its count apart. `null` ends it, before a question or a program sharing the
   * terminal writes there. An older copy of the library may lack it.
   */
  progress?(text: ReportText | null, count?: ProgressCount): void;
}
