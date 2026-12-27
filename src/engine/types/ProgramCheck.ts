import type { CommandPath } from "#declarations";

/**
 * What checking the declarations of a sound program finds.
 */
export interface ProgramCheck {
  /**
   * Each command its mount's check reports unavailable here, with the reason,
   * its declaration never loaded.
   */
  readonly unavailable: readonly {
    readonly path: CommandPath;
    readonly reason: string;
  }[];
}
