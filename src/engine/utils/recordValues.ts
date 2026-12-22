import { freeze, record } from "@auaust/toolkit/object";

import type { OptionDeclaration } from "#declarations";

/**
 * The value of each of `options` by option key: the one `given` holds,
 * else its default.
 *
 * @pure
 */
export function recordValues(
  options: readonly OptionDeclaration[],
  given: ReadonlyMap<OptionDeclaration, unknown>,
): Readonly<Record<string, unknown>> {
  return freeze(
    record(
      options.map((option) => {
        return [
          option.key,
          given.has(option) ? given.get(option) : option.default,
        ];
      }),
    ),
  );
}
