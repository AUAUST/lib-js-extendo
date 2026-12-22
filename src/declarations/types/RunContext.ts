import type { Run } from "#declarations/apis";
import type { Reporter } from "#reports";

/**
 * What a command's action reads of the run it executes in. An older copy of the
 * library may run it: check an optional member before using it.
 */
export interface RunContext {
  readonly signal: AbortSignal;
  readonly reporter: Reporter;
  readonly run: Run;
}
