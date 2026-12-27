import type { ExtensionDeclaration } from "#declarations";

/**
 * What a program is checked with.
 */
export interface CheckSettings {
  /**
   * The extensions its runs have, the default ones unless given.
   */
  readonly extensions?: readonly ExtensionDeclaration[];
}
