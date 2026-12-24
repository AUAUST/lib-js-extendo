import { isDeclaredFlag } from "#engine/utils/isDeclaredFlag.ts";
import type { OptionDeclaration } from "#declarations";
import type { ParseToken } from "#engine/types";

const negativeNumber = /^-(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/u;

/**
 * The indexes of the `args` that `tokens` read as undeclared flags although
 * they are negative numbers.
 *
 * @pure
 */
export function findNegativeArguments(
  args: readonly string[],
  tokens: readonly ParseToken[],
  known: ReadonlyMap<string, OptionDeclaration>,
): ReadonlySet<number> {
  const numbers = new Set<number>();

  for (const token of tokens) {
    if (
      token.kind === "option" &&
      negativeNumber.test(args[token.index] ?? "") &&
      !isDeclaredFlag(known.get(token.name), token)
    ) {
      numbers.add(token.index);
    }
  }

  return numbers;
}
