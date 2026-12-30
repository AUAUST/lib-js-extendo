import { join, map } from "@auaust/toolkit/array";

import { quoteArgument } from "#extensions/navigator/utils/quoteArgument.ts";

/**
 * States the texts given to an argument or option after its name, nothing
 * when it is not given.
 *
 * @pure
 */
export function describeGiven(texts: readonly string[] | undefined): string {
  if (texts === undefined) {
    return "";
  }

  return texts.length === 0
    ? " (given)"
    : ` = ${join(map(texts, quoteArgument), " ")}`;
}
