import { get } from "@auaust/toolkit/object";

import type { CommandDeclaration } from "#declarations/types";

/**
 * Whether `value` is a command, whichever copy of the library declared it.
 *
 * @pure
 */
export function isCommand(value: unknown): value is CommandDeclaration {
  const kind = get(value, "kind");

  return kind === "parsing" || kind === "forwarding";
}
