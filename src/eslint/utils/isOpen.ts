import { some } from "@auaust/toolkit/array";

import type { NodeOf } from "#eslint/types";

/**
 * Tells whether an object literal may hold keys its source does not name.
 *
 * @pure
 */
export function isOpen({ properties }: NodeOf<"ObjectExpression">): boolean {
  return some(properties, (property) => {
    return property.type === "SpreadElement" || property.computed;
  });
}
