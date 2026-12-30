import type { RunExtensions } from "#defaults/types/RunExtensions.ts";
import type { RunSettings } from "#engine";
import type { Output } from "#scenarios";

/**
 * How a program runs, on the default output and extensions unless given.
 */
export interface ProgramRunSettings extends Omit<RunSettings, "extensions"> {
  /**
   * What the run adds to every command, the default extensions unless given.
   */
  readonly extensions?: RunExtensions | undefined;
  /**
   * Where the run prints, the default scenarios unless given.
   */
  readonly output?: Output | undefined;
}
