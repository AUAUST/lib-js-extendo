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
   * The first failure to load one of them.
   */
  readonly failure?: { readonly error: unknown };
}
