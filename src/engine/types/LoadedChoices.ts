import type { ArgumentDeclaration, OptionDeclaration } from "#declarations";

/**
 * The choices of a command's options and arguments, once loaded.
 */
export type LoadedChoices = ReadonlyMap<
  OptionDeclaration | ArgumentDeclaration,
  readonly string[] | undefined
>;
