import type { ProgramInspector } from "#core/apis/ProgramInspector.ts";
import type { Run } from "#core/apis/Run.ts";

/**
 * A program run, with what only its owner may do to it.
 */
export interface OwnedRun {
  /**
   * The run its context hands to commands.
   */
  readonly run: Run;
  /**
   * Gives the run its program, for every later read of `run.program`.
   */
  setProgram(program: ProgramInspector): void;
}
