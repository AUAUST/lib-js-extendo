import type { ExecutableOptions } from "#executables/types/ExecutableOptions.ts";
import type { ExecutableResult } from "#executables/types/ExecutableResult.ts";

/**
 * Runs a program.
 */
export type Executable = (
  args?: readonly string[],
  options?: ExecutableOptions,
) => Promise<ExecutableResult>;
