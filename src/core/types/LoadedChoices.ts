import type { ArgumentDeclaration } from "#core/types/ArgumentDeclaration.ts";
import type { OptionDeclaration } from "#core/types/OptionDeclaration.ts";

/**
 * The choices of a command's options and arguments, once loaded.
 */
export type LoadedChoices = ReadonlyMap<
  OptionDeclaration | ArgumentDeclaration,
  readonly string[] | undefined
>;
