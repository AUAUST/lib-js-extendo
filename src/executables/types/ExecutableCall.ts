import type { ExecutableOptions } from "#executables/types/ExecutableOptions.ts";

/**
 * One run of a program, its defaults applied.
 */
export interface ExecutableCall {
  readonly command: string;
  readonly args: readonly string[];
  readonly options: ExecutableOptions;
}
