import type { Run } from "#declarations/apis";
import type { Reporter } from "#reports";

/**
 * What a command's action reads of the run it executes in: the signal aborting
 * it, the reporter printing its output and the run it belongs to.
 */
export interface RunContext {
  readonly signal: AbortSignal;
  readonly reporter: Reporter;
  readonly run: Run;
}
