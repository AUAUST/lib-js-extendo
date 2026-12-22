import type { CommandUsageError } from "#declarations/errors/CommandUsageError.ts";
import type { CommandDeclaration } from "#declarations/types/CommandDeclaration.ts";
import type { CommandPath } from "#declarations/types/CommandPath.ts";

/**
 * Where the arguments an extension takes over led.
 */
export interface TakeOverRequest {
  /**
   * The path of the command reached.
   */
  readonly path: CommandPath;
  /**
   * The program's root, then each command of `path`.
   */
  readonly commands: readonly [CommandDeclaration, ...CommandDeclaration[]];
  /**
   * The usage errors of a failed resolution, empty otherwise.
   */
  readonly errors: readonly CommandUsageError[];
  /**
   * Whether the resolution failed at a group given no command.
   */
  readonly unnamed: boolean;
}
