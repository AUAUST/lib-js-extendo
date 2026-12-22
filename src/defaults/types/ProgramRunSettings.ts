import type { RunSettings } from "#engine";
import type { Output } from "#scenarios";

/**
 * How a program runs, on the default output and extensions unless given.
 */
export interface ProgramRunSettings extends RunSettings {
  /**
   * Where the run prints, the default scenarios unless given.
   */
  readonly output?: Output | undefined;
}
