import type { LoadedDeclarations } from "#declarations";
import type { LoadedChoices } from "#engine/types/LoadedChoices.ts";

/**
 * The options and arguments a command declares, loaded with their choices.
 */
export interface CommandLayers extends Pick<
  LoadedDeclarations,
  "options" | "arguments"
> {
  readonly choices: LoadedChoices;
  /**
   * What each of them failing to load fails with, then the error of an argument
   * no value can reach.
   */
  readonly failures: readonly unknown[];
  /**
   * Whether every option loaded, so a name none holds is no option's.
   */
  readonly holdsEveryOption: boolean;
}
