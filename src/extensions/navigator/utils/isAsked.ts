import type { Declared } from "#extensions/navigator/types";

/**
 * Whether `declared` takes a value to ask for, unlike a boolean option.
 *
 * @pure
 */
export function isAsked(declared: Declared): boolean {
  return declared.kind === "argument" || declared.type === "string";
}
