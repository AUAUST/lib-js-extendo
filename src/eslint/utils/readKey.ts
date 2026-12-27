import type { NodeOf } from "#eslint/types";

/**
 * Reads the name of an object literal's property, `undefined` when computed.
 *
 * @pure
 */
export function readKey({
  computed,
  key,
}: Pick<NodeOf<"Property">, "computed" | "key">): string | undefined {
  if (computed) {
    return;
  }

  return key.type === "Identifier"
    ? key.name
    : key.type === "Literal"
      ? String(key.value)
      : undefined;
}
