import type { CommandPath } from "#core/types/CommandPath.ts";

/**
 * What a command's `parse` receives last, beside the declared values.
 */
export interface CommandInvocation {
  readonly path: CommandPath;
  /**
   * The value of every option the command declares, loaded ones included, keyed
   * by name; run options aside.
   */
  readonly options: Readonly<Record<string, unknown>>;
}
