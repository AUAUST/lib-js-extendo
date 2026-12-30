import type { ProgramDeclaration } from "#declarations";
import type { ProgramRunSettings } from "#defaults";
import type { ProjectLaunch } from "#launch/types/ProjectLaunch.ts";

/**
 * A program a launch runs, with the settings it runs with.
 */
export interface ProgramLaunch extends ProgramRunSettings {
  readonly program: ProgramDeclaration;
  /**
   * The project whose copy may run the program, supplying the engine and the
   * default output and extensions together.
   */
  readonly project?: ProjectLaunch | undefined;
}
