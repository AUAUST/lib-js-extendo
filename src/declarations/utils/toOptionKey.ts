import { toUpperCase } from "@auaust/toolkit/string";

import type { OptionKey } from "#declarations/types";

/**
 * The key an option named `name` gives its value, as `OptionKey` states it.
 *
 * @pure
 */
export function toOptionKey<Name extends string>(name: Name): OptionKey<Name>;
export function toOptionKey(name: string): string {
  return name.replaceAll(/-+(.?)/gu, (_dash, next: string) => {
    return toUpperCase(next);
  });
}
