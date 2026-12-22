import type { Annotation } from "#declarations/types/Annotation.ts";
import type { CommandDeclaration } from "#declarations/types/CommandDeclaration.ts";
import type { Lazy } from "#declarations/types/Lazy.ts";

/**
 * A subcommand named up front, its declaration loaded only once matched or its
 * whole group loads, mounted under its own names whatever the declaration names.
 */
export interface CommandMount {
  readonly kind: "mount";
  readonly name: string;
  readonly aliases: readonly string[];
  /**
   * Where its declaration loads from, naming it in configuration and load errors.
   */
  readonly origin: string;
  /**
   * What it states for extensions, over what the command it loads states.
   */
  readonly annotations: readonly Annotation[];
  /**
   * Checks whether the command is available, without loading its declaration.
   *
   * @returns The reason it is unavailable, or `undefined` when it is available.
   */
  check?(): Promise<string | undefined>;
  readonly load: Lazy<CommandDeclaration>;
}
