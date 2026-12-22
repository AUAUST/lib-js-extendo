/**
 * What stands in for the process's exit code and output within a captured run.
 */
export interface ProcessCapture {
  exitCode: typeof process.exitCode;
  /**
   * Receives what the run writes to stdout or stderr.
   */
  write(text: string): void;
}
