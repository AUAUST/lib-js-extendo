import type { ArgumentDeclaration, OptionDeclaration } from "#declarations";

/**
 * The texts given to each argument and option of a command, as they would be
 * typed; none for a boolean option given, or one whose value is yet to ask.
 */
export type GivenValues = ReadonlyMap<
  ArgumentDeclaration | OptionDeclaration,
  readonly string[]
>;
