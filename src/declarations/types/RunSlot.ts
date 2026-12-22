import type { Run } from "#declarations/apis";

/**
 * A value a program run holds once for its whole length, created on the run's
 * first read of the slot; the slot object itself is its key.
 */
export interface RunSlot<Value> {
  /**
   * Called once: a read while arguments resolve creates the value without
   * `run.program`, and later reads return that same value.
   */
  create(run: Run): Value;
}
