/**
 * Facts attached to a reported message, each printed as the printer chooses.
 */
export interface ReportData {
  /**
   * What the message is about, read before its text.
   */
  readonly subject?: string;
  /**
   * What qualifies the message, read after its text.
   */
  readonly detail?: string;
  /**
   * The file or option at fault.
   */
  readonly source?: string;
  /**
   * What resolves the reported problem.
   */
  readonly fix?: string;
}
