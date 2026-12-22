import { chainAnnotation } from "#extensions/chain/declarers/chainAnnotation.ts";
import type { CommandDeclaration } from "#declarations";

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
