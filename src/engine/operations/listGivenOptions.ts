import { flatMap } from "@auaust/toolkit/array";
import { startsWith } from "@auaust/toolkit/string";

import { tokenizeArguments } from "#engine/operations/tokenizeArguments.ts";
import type { OptionDeclaration } from "#declarations";

/**
 * The arguments among `args` giving one of `options`, a value kept apart from
 * its flag only when it cannot be taken for another flag.
 */
export function listGivenOptions(
  options: readonly OptionDeclaration[],
  args: readonly string[],
): readonly string[] {
  const known = new Map(options.map((option) => [option.name, option]));

  return flatMap(tokenizeArguments(args, known), (token) => {
    if (token.kind !== "option" || !known.has(token.name)) {
      return [];
    }

    if (token.value === undefined) {
      return [token.rawName];
    }

    return token.value === "" || startsWith(token.value, "-")
      ? [`--${token.name}=${token.value}`]
      : [token.rawName, token.value];
  });
}
