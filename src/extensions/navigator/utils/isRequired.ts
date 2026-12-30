import type { Declared } from "#extensions/navigator/types";

/**
 * Whether the command does not run without `declared`.
 *
 * @pure
 */
export function isRequired(declared: Declared): boolean {
  return declared.kind === "argument" ? !declared.optional : declared.required;
}
