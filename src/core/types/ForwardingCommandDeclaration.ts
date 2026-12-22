import type { Annotation } from "#core/types/Annotation.ts";
import type { CommandPath } from "#core/types/CommandPath.ts";
import type { Lazy } from "#core/types/Lazy.ts";

/**
 * A command passing every argument after its name, options included, to its
 * action as they come; it takes no run options.
 */
export interface ForwardingCommandDeclaration {
  readonly kind: "forwarding";
  readonly name: string;
  readonly aliases: readonly string[];
  readonly description?: Lazy<string, [path: CommandPath]>;
  /**
   * What the command states for extensions, each reading its own.
   */
  readonly annotations: readonly Annotation[];
  readonly action: unknown;
}
