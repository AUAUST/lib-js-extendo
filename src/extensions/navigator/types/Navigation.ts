import type { ProgramInspector, RedirectRequest } from "#declarations";
import type { CommandLine, Prompts } from "#extensions/navigator/apis";

/**
 * What every step of the navigator reads the program and asks through.
 */
export interface Navigation {
  readonly inspector: ProgramInspector;
  readonly prompts: Prompts;
  readonly line: CommandLine;
  readonly request: RedirectRequest;
}
