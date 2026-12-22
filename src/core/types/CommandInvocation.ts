import type { CommandPath } from "#core/types/CommandPath.ts";

/**
 * What a command's `parse` receives last, after the declared values.
 */
export interface CommandInvocation {
  readonly path: CommandPath;
}
