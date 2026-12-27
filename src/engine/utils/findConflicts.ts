import { filter, includes } from "@auaust/toolkit/array";

import { CommandUsageError, type OptionDeclaration } from "#declarations";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";

/**
 * The usage error of each of `options` given with one of `others`, where either
 * names the other as conflicting.
 *
 * @pure
 */
export function findConflicts(
  options: readonly OptionDeclaration[],
  others: readonly OptionDeclaration[],
): CommandUsageError[] {
  return options.flatMap((option) => {
    const conflicting = filter(others, (other) => {
      return (
        includes(option.conflicts, other.name) ||
        includes(other.conflicts, option.name)
      );
    });

    return conflicting.map((other) => {
      return new CommandUsageError(
        `option '${describeOptionFlags(option)}' cannot be used with option '${describeOptionFlags(other)}'`,
      );
    });
  });
}
