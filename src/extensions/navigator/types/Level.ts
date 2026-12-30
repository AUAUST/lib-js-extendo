import type { UnavailableCommand } from "#declarations";
import type { CommandRow } from "#extensions/navigator/types/CommandRow.ts";

/**
 * What a group holds directly.
 */
export interface Level {
  readonly commands: readonly CommandRow[];
  readonly unavailable: readonly UnavailableCommand[];
  /**
   * What failed to load.
   */
  readonly failures: readonly unknown[];
}
