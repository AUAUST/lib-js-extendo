import { get } from "@auaust/toolkit/object";

import { isCommand, type CommandEntry } from "#declarations";

/**
 * Whether `value` is a command or a mount, whichever copy of the library
 * declared it.
 *
 * @pure
 */
export function isCommandEntry(value: unknown): value is CommandEntry {
  return isCommand(value) || get(value, "kind") === "mount";
}
