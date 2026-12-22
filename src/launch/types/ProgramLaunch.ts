import type { ProgramDeclaration } from "#declarations";
import type { ProgramRunSettings } from "#defaults";

/**
 * A program a launch runs, with the settings it runs with.
 */
export interface ProgramLaunch extends ProgramRunSettings {
  readonly program: ProgramDeclaration;
}
