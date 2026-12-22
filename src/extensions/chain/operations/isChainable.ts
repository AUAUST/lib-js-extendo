import { chainAnnotation } from "#extensions/chain/operations/chainAnnotation.ts";
import type { CommandDeclaration } from "#core";

/**
 * Whether `command` may chain, the groups above it aside.
 *
 * @confined
 */
export function isChainable(command: CommandDeclaration): boolean {
  return (
    command.kind !== "forwarding" &&
    chainAnnotation.read(command).chainable !== false
  );
}
