import type { LoadedChoices } from "#core/types/LoadedChoices.ts";
import type { LoadedDeclarations } from "#core/types/LoadedDeclarations.ts";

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
