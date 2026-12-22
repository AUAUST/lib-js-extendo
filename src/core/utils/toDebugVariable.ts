import { toUpperCase } from "@auaust/toolkit/string";

/**
 * The environment variable turning debug on for the program named `name`: that
 * name in upper case, each character no shell accepts in a variable turned into
 * `_`, followed by `_DEBUG`.
 *
 * @pure
 */
export function toDebugVariable(name: string): string {
  return `${toUpperCase(name).replaceAll(/[^A-Z0-9_]/gu, "_")}_DEBUG`;
}
