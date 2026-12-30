import type { RunExtensions } from "#defaults";

/**
 * What a program is checked with.
 */
export interface CheckSettings {
  /**
   * The extensions its runs have, the default ones unless given.
   */
  readonly extensions?: RunExtensions;
}
