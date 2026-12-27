import { readKey } from "#eslint/utils/readKey.ts";
import type { NodeOf } from "#eslint/types";

/**
 * Finds the property an object literal states under `name`.
 *
 * @pure
 */
export function findProperty(
  { properties }: NodeOf<"ObjectExpression">,
  name: string,
): NodeOf<"Property"> | undefined {
  return properties.find((property) => {
    return property.type === "Property" && readKey(property) === name;
  }) as NodeOf<"Property"> | undefined;
}
