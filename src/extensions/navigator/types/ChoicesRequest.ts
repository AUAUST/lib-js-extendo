/**
 * How any number of `choices` are asked for, at least one when `required`.
 */
export interface ChoicesRequest {
  readonly message: string;
  readonly choices: readonly string[];
  readonly given: readonly string[];
  readonly required: boolean;
  /**
   * The command line with `ticked` given, once `next` is.
   */
  readLine(ticked: readonly string[], next: readonly string[]): string;
}
