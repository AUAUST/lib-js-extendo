import type { ExtensionDeclaration } from "#core/types/ExtensionDeclaration.ts";
import type { RunContext } from "#core/types/RunContext.ts";
import type { RunFailure } from "#core/types/RunFailure.ts";

/**
 * How a program run reacts to its environment and failures.
 */
export interface RunSettings {
  /**
   * What the run adds to every command, mounted programs' included.
   */
  readonly extensions?: readonly ExtensionDeclaration[];
  /**
   * The arguments to run on, as `process.argv` holds them.
   */
  readonly argv?: readonly string[];
  /**
   * Aborts the run: it ends with exit code 130 unless failing already, silent
   * below the debug level and never reaching the failure handler.
   */
  readonly signal?: AbortSignal;
  /**
   * Handles a failure instead of the run reporting it, free to override the
   * exit code 1 set before.
   */
  onError?(error: unknown, failure: RunFailure): Promise<void> | void;
  /**
   * Settles the debug level through `context.run` before an unflagged failure
   * other than a usage error reports.
   */
  resolveDebug?(context: RunContext): Promise<void>;
  /**
   * Leads the report of a failure other than a usage error.
   */
  explain?(error: unknown): string | undefined;
}
