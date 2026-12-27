import type { Resolution } from "#declarations/types";

/**
 * Splits a run into invocations run in order, and judges which may be.
 */
export interface SplitEngine {
  /**
   * The arguments of each invocation, those after the program's name given;
   * discarded when the first invocation reaches a forwarding command, which
   * receives all that follows its name.
   */
  split(args: readonly string[]): readonly (readonly string[])[];
  /**
   * Why `resolution`, one invocation of several, keeps the run from starting, or
   * `undefined` when it may run.
   */
  refuse?(
    resolution: Exclude<Resolution, { kind: "failure" }>,
  ): string | undefined;
}
