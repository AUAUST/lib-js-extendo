import type { CommandDeclaration } from "#core/types/CommandDeclaration.ts";
import type { UnavailableCommand } from "#core/types/UnavailableCommand.ts";

export interface SubcommandListing {
  readonly commands: readonly CommandDeclaration[];
  /**
   * Each mount its check reports unavailable, its declaration never loaded.
   */
  readonly unavailable: readonly UnavailableCommand[];
  /**
   * The error of each loader, check and mount that failed to load.
   */
  readonly failures: readonly unknown[];
}
