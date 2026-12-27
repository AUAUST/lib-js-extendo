import type { CommandPath, Lazy } from "#declarations";

/**
 * What a command states for help alone.
 */
export interface HelpNotes {
  /**
   * When to consider the command, printed beside its description, its lines kept.
   */
  readonly consider?: Lazy<string, [path: CommandPath]>;
  /**
   * With `true`, the command and those below it serve other programs, like git's
   * plumbing: help lists them only on `--plumbing`.
   */
  readonly plumbing?: boolean;
  /**
   * Text printed after the command's contract, its lines, blank lines and lists
   * kept: the place for what a description is too short to hold.
   */
  readonly after?: Lazy<string, [path: CommandPath]>;
}
