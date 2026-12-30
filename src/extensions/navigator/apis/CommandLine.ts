/**
 * The shell line a person builds, `args` being what follows the run options
 * they started with.
 */
export interface CommandLine {
  /**
   * The line running `args`, as a shell reads it.
   */
  describe(args: readonly string[]): string;
  /**
   * The line running `next`, what differs from the one running `built` marked,
   * and what `next` only removes struck. Without styles, the line alone.
   */
  compare(built: readonly string[], next: readonly string[]): string;
}
