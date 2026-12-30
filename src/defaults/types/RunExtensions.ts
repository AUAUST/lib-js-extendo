import type { ExtensionDeclaration } from "#declarations";

/**
 * The extensions of a run, in place of the default ones, or what composes them
 * from the default ones of the copy of the library running it.
 */
export type RunExtensions =
  | readonly ExtensionDeclaration[]
  | ((
      defaults: readonly ExtensionDeclaration[],
    ) => readonly ExtensionDeclaration[]);
