import type { CommandPath, ProgramInspector } from "#declarations";

/**
 * What the help of the command at `path` reads with, `failures` collecting
 * what fails to load.
 */
export interface HelpReading {
  readonly inspector: ProgramInspector;
  readonly path: CommandPath;
  readonly failures: unknown[];
}
