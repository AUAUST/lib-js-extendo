import type { ProgramDeclaration, RunSettings } from "#core";
import type { Output } from "#scenarios";

/**
 * A program a launch runs, with the settings it runs with.
 */
export interface ProgramLaunch extends RunSettings {
  readonly program: ProgramDeclaration;
  /**
   * Where the run prints, the default scenarios unless given.
   */
  readonly output?: Output;
}
