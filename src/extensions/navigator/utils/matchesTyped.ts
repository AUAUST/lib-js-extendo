import { includes, toLowerCase, trim } from "@auaust/toolkit/string";

/**
 * Whether `text` holds what a person typed to narrow a list, whatever its case.
 *
 * @pure
 */
export function matchesTyped(text: string, typed: string): boolean {
  return includes(toLowerCase(text), toLowerCase(trim(typed)));
}
