import { get } from "@auaust/toolkit/object";

import type { CommandSource } from "#core/types";

/**
 * Whether `value` is a command source.
 *
 * @pure
 */
export function isCommandSource(value: unknown): value is CommandSource {
  return (
    get(value, "kind") === "source" && get(value, "commands") !== undefined
  );
}
