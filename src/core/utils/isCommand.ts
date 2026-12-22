import { isObject } from "@auaust/toolkit";

import type { CommandDeclaration } from "#core/types";

/**
 * Whether `value` is a command, whichever copy of the library declared it.
 *
 * @pure
 */
export function isCommand(value: unknown): value is CommandDeclaration {
  return (
    isObject(value) &&
    "kind" in value &&
    (value.kind === "parsing" || value.kind === "forwarding")
  );
}
