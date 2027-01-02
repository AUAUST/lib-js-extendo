import { toUpperCase } from "@auaust/toolkit/string";

/**
 * The variable turning debug on for the program `name`: that name in upper
 * case as a shell accepts it, `_` leading a digit and replacing other
 * characters, then `_DEBUG`.
 *
 * @pure
 */
export function toDebugVariable(name: string): string {
  const stem = toUpperCase(name)
    .replaceAll(/[^A-Z0-9_]/gu, "_")
    .replace(/^(?=\d)/u, "_");

  return `${stem}_DEBUG`;
}
