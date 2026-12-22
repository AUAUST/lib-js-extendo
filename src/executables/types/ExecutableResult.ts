/**
 * What a program that ended with a passing exit code gave.
 */
export interface ExecutableResult {
  readonly exitCode: number;
  /**
   * The text as written, empty when `stdio` does not pipe it.
   */
  readonly stdout: string;
  /**
   * The text as written, empty when `stdio` does not pipe it.
   */
  readonly stderr: string;
}
