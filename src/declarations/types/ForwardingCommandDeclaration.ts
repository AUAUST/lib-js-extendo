import type { Annotation } from "#declarations/types/Annotation.ts";
import type { PathLazy } from "#declarations/types/PathLazy.ts";

/**
 * A command passing every argument after its name, options included, to its
 * action as they come; it takes no run options.
 */
export interface ForwardingCommandDeclaration {
  readonly kind: "forwarding";
  readonly name: string;
  readonly aliases: readonly string[];
  readonly description?: PathLazy<string>;
  /**
   * What the command states for extensions, each reading its own.
   */
  readonly annotations: readonly Annotation[];
  readonly action: unknown;
}
