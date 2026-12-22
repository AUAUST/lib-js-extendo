import type { ExecutableResult } from "#executables/types/ExecutableResult.ts";

/**
 * How a program ended, whichever way: with exit code 0 and no output unless
 * it states otherwise.
 */
export interface ExecutableAnswer extends Partial<{
  [Key in keyof ExecutableResult]: ExecutableResult[Key] | undefined;
}> {
  /**
   * The signal that killed it, over any exit code.
   */
  readonly signal?: NodeJS.Signals | undefined;
  /**
   * Why it did not start, over everything else.
   */
  readonly unstarted?: Error | undefined;
}
