import { helpAnnotation } from "#extensions/help/declarers/helpAnnotation.ts";
import type { CommandDeclaration } from "#declarations";

/**
 * Whether `command` itself states it is plumbing.
 *
 * @confined
 */
export function isPlumbing(command: CommandDeclaration): boolean {
  return helpAnnotation.read(command).plumbing === true;
}
